import prisma from '../utils/prisma.js';
import PredictionService from './predictionService.js';
import EmailService from './emailService.js';
import { emitQueueUpdate, emitPatientNotification } from '../utils/socket.js';

export class QueueService {
  /**
   * Generates a unique queue token for a doctor on a specific date inside a safe transaction.
   * Concurrency-safe: reads max tokenNumber and increments.
   */
  static async allocateToken(tx, doctorId, queueDate) {
    const startOfDay = new Date(queueDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(queueDate);
    endOfDay.setHours(23, 59, 59, 999);

    const latestEntry = await tx.queueEntry.findFirst({
      where: {
        doctorId,
        queueDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      orderBy: { tokenNumber: 'desc' },
    });

    const tokenNumber = latestEntry ? latestEntry.tokenNumber + 1 : 1;
    const doctor = await tx.doctor.findUnique({
      where: { id: doctorId },
      include: { department: true },
    });

    const deptCode = doctor?.department?.code || 'GEN';
    const tokenCode = `${deptCode}-T${String(tokenNumber).padStart(3, '0')}`;

    return { tokenNumber, tokenCode };
  }

  /**
   * Check in an eligible appointment and assign or activate its queue entry.
   * Concurrency-safe, idempotent, and separates queue ETA recalculation from the database write transaction.
   */
  static async checkInAppointment(appointmentId) {
    // 1. Fetch appointment first for validation and idempotency
    const initial = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        queueEntry: true,
        patient: { include: { user: true } },
        doctor: true,
      },
    });

    if (!initial) {
      throw new Error('Appointment not found.');
    }
    if (initial.status === 'CANCELLED') {
      throw new Error('Cannot check in to a cancelled appointment.');
    }
    if (initial.status === 'COMPLETED') {
      throw new Error('Appointment is already completed.');
    }
    if (initial.status === 'CHECKED_IN' && initial.queueEntry) {
      return { appointment: initial, queueEntry: initial.queueEntry };
    }

    // 2. Perform atomic state update inside transaction with extended timeout
    const result = await prisma.$transaction(
      async (tx) => {
        const appointment = await tx.appointment.findUnique({
          where: { id: appointmentId },
          include: { queueEntry: true },
        });

        if (!appointment) throw new Error('Appointment not found.');
        if (appointment.status === 'CANCELLED') throw new Error('Cannot check in to a cancelled appointment.');
        if (appointment.status === 'COMPLETED') throw new Error('Appointment is already completed.');
        if (appointment.status === 'CHECKED_IN' && appointment.queueEntry) {
          return { appointment, queueEntry: appointment.queueEntry };
        }

        const now = new Date();
        let queueEntry = appointment.queueEntry;

        if (!queueEntry) {
          const { tokenNumber, tokenCode } = await this.allocateToken(tx, appointment.doctorId, appointment.appointmentDate);

          const activeCount = await tx.queueEntry.count({
            where: {
              doctorId: appointment.doctorId,
              queueDate: appointment.appointmentDate,
              status: { in: ['WAITING', 'CALLED'] },
            },
          });

          const position = activeCount + 1;

          queueEntry = await tx.queueEntry.create({
            data: {
              appointmentId: appointment.id,
              doctorId: appointment.doctorId,
              tokenNumber,
              tokenCode,
              queueDate: appointment.appointmentDate,
              status: 'WAITING',
              position,
              patientsAhead: Math.max(0, position - 1),
            },
          });
        } else {
          queueEntry = await tx.queueEntry.update({
            where: { id: queueEntry.id },
            data: { status: 'WAITING' },
          });
        }

        const updatedAppointment = await tx.appointment.update({
          where: { id: appointmentId },
          data: {
            status: 'CHECKED_IN',
            checkedInAt: now,
          },
        });

        return {
          appointment: updatedAppointment,
          queueEntry,
          doctorId: appointment.doctorId,
          appointmentDate: appointment.appointmentDate,
        };
      },
      { timeout: 15000, maxWait: 5000 }
    );

    // 3. Recalculate queue positions OUTSIDE the transaction using standard prisma
    try {
      if (result.doctorId && result.appointmentDate) {
        await this.recalculateQueuePositions(result.doctorId, result.appointmentDate);
      }
    } catch (err) {
      console.warn('[QueueService] Background queue recalculation non-fatal warning:', err.message);
    }

    return { appointment: result.appointment, queueEntry: result.queueEntry };
  }

  /**
   * Recalculates all waiting patient positions and estimated waiting times for a doctor.
   */
  static async recalculateQueuePositions(doctorId, queueDate, externalTx = null) {
    const runner = externalTx || prisma;

    const startOfDay = new Date(queueDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(queueDate);
    endOfDay.setHours(23, 59, 59, 999);

    const activeEntries = await runner.queueEntry.findMany({
      where: {
        doctorId,
        queueDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: { in: ['WAITING', 'CALLED'] },
      },
      orderBy: [
        { priority: 'desc' }, // URGENT/EMERGENCY first
        { position: 'asc' }, // Preserve the maintained queue order
        { tokenNumber: 'asc' }, // Tie-breaker
      ],
      include: {
        appointment: {
          include: { patient: { include: { user: true } } },
        },
      },
    });

    let currentPos = 1;
    for (const entry of activeEntries) {
      const prediction = await PredictionService.calculateWaitTime({
        doctorId,
        position: currentPos,
        appointmentId: entry.appointmentId,
      });

      await runner.queueEntry.update({
        where: { id: entry.id },
        data: {
          position: currentPos,
          patientsAhead: prediction.patientsAhead,
          estimatedWaitMinutes: prediction.estimatedWaitMinutes,
          expectedConsultTime: prediction.expectedConsultTime,
        },
      });

      // Notify patient of queue change
      if (entry.appointment?.patient?.user?.id) {
        emitPatientNotification(entry.appointment.patient.user.id, {
          title: 'Queue Position Updated',
          message: `Your current position is #${currentPos}. Estimated wait: ~${prediction.estimatedWaitMinutes} mins.`,
          type: 'QUEUE_UPDATE',
        });
      }

      currentPos++;
    }

    // Broadcast real-time update to anyone listening to this doctor's queue
    emitQueueUpdate(doctorId, {
      queueDate,
      activeCount: activeEntries.length,
      timestamp: new Date(),
    });
  }

  
  /**
   * Call a waiting patient (Admin action).
   * Changes only the queue entry status, not the appointment status.
   */
  
static async callPatient(queueEntryId) {
  const result = await prisma.$transaction(
    async (tx) => {
      const entry = await tx.queueEntry.findUnique({
        where: { id: queueEntryId },
        include: {
          appointment: {
            include: {
              patient: {
                include: { user: true },
              },
              doctor: true,
            },
          },
        },
      });

      if (!entry) {
        throw new Error('Queue entry not found.');
      }

      if (entry.status !== 'WAITING') {
        throw new Error('Only waiting patients can be called.');
      }

      const updated = await tx.queueEntry.update({
        where: { id: queueEntryId },
        data: {
          status: 'CALLED',
          calledAt: new Date(),
        },
      });

      return { updated, entry };
    },
    { timeout: 15000, maxWait: 5000 }
  );

  const entry = result.entry;
  const patient = entry.appointment?.patient?.user;

  if (patient?.id) {
    const notification = {
      title: `Token ${entry.tokenCode} Called!`,
      message:
        'Your token has been called. Please contact the clinic or proceed to the consultation area.',
      type: 'QUEUE_UPDATE',
    };

    try {
      // Save the notification for the Patient Dashboard.
      await prisma.notification.create({
        data: {
          userId: patient.id,
          ...notification,
        },
      });

      // Send the live notification.
      emitPatientNotification(patient.id, notification);
    } catch (notificationError) {
      console.warn(
        '[QueueService] Call notification error:',
        notificationError.message
      );
    }

    // Email delivery must not undo the queue status change.
    try {
      const emailResult = await EmailService.sendPatientUpdateEmail({
        patientEmail: patient.email,
        patientName: patient.fullName,
        subject: notification.title,
        title: notification.title,
        message: notification.message,
        tokenCode: entry.tokenCode,
        doctorName: entry.appointment?.doctor?.fullName,
        appointmentDate: entry.appointment?.appointmentDate,
        slotTime: entry.appointment?.slotTime,
      });

      if (!emailResult.success) {
        console.warn(
          '[QueueService] Call email failed:',
          emailResult.status
        );
      }
    } catch (emailError) {
      console.warn(
        '[QueueService] Call email error:',
        emailError.message
      );
    }
  }

  // Refresh queue positions and broadcast the CALLED status to the Doctor portal.
  try {
    await this.recalculateQueuePositions(entry.doctorId, entry.queueDate);
  } catch (err) {
    console.warn('[QueueService] Call queue broadcast warning:', err.message);
  }

  // Deliberately do not start the consultation here.
  return result.updated;
}


  /**
   * Start consultation (Admin action)
   */
  static async startConsultation(queueEntryId) {
    const result = await prisma.$transaction(
      async (tx) => {
        const entry = await tx.queueEntry.findUnique({
          where: { id: queueEntryId },
          include: { appointment: true },
        });

        if (!entry) throw new Error('Queue entry not found.');

        await tx.queueEntry.update({
          where: { id: queueEntryId },
          data: {
            status: 'CONSULTING',
            servedAt: new Date(),
          },
        });

        await tx.appointment.update({
          where: { id: entry.appointmentId },
          data: { status: 'CONSULTING' },
        });

        // Create consultation record
        const consultation = await tx.consultation.upsert({
          where: { appointmentId: entry.appointmentId },
          update: { startedAt: new Date() },
          create: {
            appointmentId: entry.appointmentId,
            doctorId: entry.doctorId,
            startedAt: new Date(),
          },
        });

        return { consultation, entry };
      },
      { timeout: 15000, maxWait: 5000 }
    );

    try {
      await this.recalculateQueuePositions(result.entry.doctorId, result.entry.queueDate);
    } catch (err) {
      console.warn('[QueueService] Background queue recalculation warning:', err.message);
    }

    return result.consultation;
  }

  /**
   * Complete consultation (Admin action)
   */
  static async completeConsultation(appointmentId, notes = '', diagnosis = '', prescription = '') {
    const result = await prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const existingConsult = await tx.consultation.findUnique({
          where: { appointmentId },
        });

      if (!existingConsult) {
      throw new Error(
      'Consultation has not started yet. Please start the consultation before completing it.'
      );
    }

    if (existingConsult.endedAt) {
    throw new Error('This consultation has already been completed.');
  }

        let durationMinutes = 15;
        if (existingConsult?.startedAt) {
          durationMinutes = Math.max(1, Math.round((now.getTime() - new Date(existingConsult.startedAt).getTime()) / 60000));
        }

        const updatedConsult = await tx.consultation.update({
          where: { appointmentId },
          data: {
            endedAt: now,
            durationMinutes,
            notes,
            diagnosis,
            prescription,
          },
        });

        await tx.appointment.update({
          where: { id: appointmentId },
          data: { status: 'COMPLETED' },
        });

        const entry = await tx.queueEntry.findUnique({
          where: { appointmentId },
          include: {
            appointment: {
              include: {
                patient: { include: { user: true } },
                doctor: true,
              },
            },
          },
        });

        if (entry) {
          await tx.queueEntry.update({
            where: { id: entry.id },
            data: {
              status: 'COMPLETED',
              completedAt: now,
            },
          });
        }

        return { updatedConsult, entry };
      },
      { timeout: 15000, maxWait: 5000 }
    );

    // Send consultation completion email after the database transaction.
    const completedPatient = result.entry?.appointment?.patient?.user;
    const completedAppointment = result.entry?.appointment;

    // Save and broadcast an in-app consultation completion notification.
    if (completedPatient?.id) {
      const notification = {
        title: 'Consultation Completed',
        message: 'Your doctor has completed your consultation. Your diagnosis, prescription and consultation notes are now available in Medical Records.',
        type: 'CONSULTATION_COMPLETED',
      };

      try {
        await prisma.notification.create({
          data: {
            userId: completedPatient.id,
            ...notification,
          },
        });

        emitPatientNotification(completedPatient.id, notification);
      } catch (notificationError) {
        console.warn(
          '[QueueService] Consultation notification failed:',
          notificationError.message
        );
      }
    }

    if (completedPatient?.email) {
      try {
        const emailResult = await EmailService.sendPatientUpdateEmail({
          patientEmail: completedPatient.email,
          patientName: completedPatient.fullName,
          subject: 'Consultation Completed - MediQueue AI',
          title: 'Consultation Completed',
          message: `Your consultation for token ${result.entry.tokenCode} has been completed. Thank you for visiting us.`,
          tokenCode: result.entry.tokenCode,
          doctorName: completedAppointment?.doctor?.fullName,
          appointmentDate: completedAppointment?.appointmentDate,
          slotTime: completedAppointment?.slotTime,
        });

        if (!emailResult.success) {
          console.warn('[QueueService] Consultation completion email failed:', emailResult.status);
        }
      } catch (emailError) {
        console.warn('[QueueService] Consultation completion email error:', emailError.message);
      }
    }

    if (result.entry) {
      try {
        await this.recalculateQueuePositions(result.entry.doctorId, result.entry.queueDate);
      } catch (err) {
        console.warn('[QueueService] Background queue recalculation warning:', err.message);
      }
    }

    // Update historical running average for doctor
    if (result.updatedConsult?.doctorId) {
      PredictionService.updateDoctorHistoricalAverage(result.updatedConsult.doctorId);
    }

    return result.updatedConsult;
  }

  /**
   * Mark as No-show (Admin action)
   */
  static async markNoShow(queueEntryId) {
    const entry = await prisma.$transaction(
      async (tx) => {
        const e = await tx.queueEntry.findUnique({
          where: { id: queueEntryId },
          include: {
            appointment: {
              include: {
                patient: { include: { user: true } },
                doctor: true,
              },
            },
          },
        });

        if (!e) throw new Error('Queue entry not found.');

        await tx.queueEntry.update({
          where: { id: queueEntryId },
          data: { status: 'SKIPPED' },
        });

        await tx.appointment.update({
          where: { id: e.appointmentId },
          data: { status: 'NO_SHOW' },
        });

        return e;
      },
      { timeout: 15000, maxWait: 5000 }
    );

    try {
      await this.recalculateQueuePositions(entry.doctorId, entry.queueDate);
    } catch (err) {
      console.warn('[QueueService] Background queue recalculation warning:', err.message);
    }

    const noShowPatient = entry.appointment?.patient?.user;
    const noShowAppointment = entry.appointment;

    if (noShowPatient?.email) {
      try {
        const emailResult = await EmailService.sendPatientUpdateEmail({
          patientEmail: noShowPatient.email,
          patientName: noShowPatient.fullName,
          subject: 'Appointment Marked as No-Show - MediQueue AI',
          title: 'Appointment Marked as No-Show',
          message: `Our records show that you missed your appointment (token ${entry.tokenCode}). Please contact the clinic if you believe this is incorrect.`,
          tokenCode: entry.tokenCode,
          doctorName: noShowAppointment?.doctor?.fullName,
          appointmentDate: noShowAppointment?.appointmentDate,
          slotTime: noShowAppointment?.slotTime,
        });

        if (!emailResult.success) {
          console.warn('[QueueService] No-show email failed:', emailResult.status);
        }
      } catch (emailError) {
        console.warn('[QueueService] No-show email error:', emailError.message);
      }
    }

    return { success: true };
  }

  /**
   * Cancel waiting queue entry (Admin action)
   */
  
  /**
   * Notify a patient who is waiting or has been called.
   * Does not change the appointment or queue status.
   */
  
static async notifyQueuePatient(queueEntryId) {
  const entry = await prisma.queueEntry.findUnique({
    where: { id: queueEntryId },
    include: {
      appointment: {
        include: {
          patient: {
            include: {
              user: true,
            },
          },
          doctor: true,
        },
      },
    },
  });

  if (!entry) {
    throw new Error('Queue entry not found.');
  }

  if (!['WAITING', 'CALLED'].includes(entry.status)) {
    throw new Error(
      'Only waiting or called patients can be notified from the live queue.'
    );
  }

  const patient = entry.appointment?.patient?.user;

  if (!patient?.id) {
    throw new Error('Patient account not found for this queue entry.');
  }

  const notification = {
    title: 'Appointment Queue Reminder',
    message:
      entry.status === 'CALLED'
        ? `Your token ${entry.tokenCode} has been called. Please contact the clinic or proceed to the consultation area.`
        : `Your appointment token ${entry.tokenCode} is waiting in the queue. Please be ready when your token is called.`,
    type: 'QUEUE_UPDATE',
  };

  // Persist the notification for the Patient Dashboard.
  await prisma.notification.create({
    data: {
      userId: patient.id,
      ...notification,
    },
  });

  // Send the notification immediately to connected patient sessions.
  emitPatientNotification(patient.id, notification);

  // Send an email without allowing email failure to undo the notification.
  try {
    const emailResult = await EmailService.sendPatientUpdateEmail({
      patientEmail: patient.email,
      patientName: patient.fullName,
      subject: notification.title,
      title: notification.title,
      message: notification.message,
      tokenCode: entry.tokenCode,
      doctorName: entry.appointment?.doctor?.fullName,
      appointmentDate: entry.appointment?.appointmentDate,
      slotTime: entry.appointment?.slotTime,
    });

    if (!emailResult.success) {
      console.warn(
        '[QueueService] Notify email failed:',
        emailResult.status
      );
    }
  } catch (emailError) {
    console.warn(
      '[QueueService] Notify email error:',
      emailError.message
    );
  }

  return {
    success: true,
    emailStatus: patient.email ? 'ATTEMPTED' : 'NO_EMAIL_ADDRESS',
  };
}
   /**
   * Cancel
   */

  
static async cancelQueueEntry(
  queueEntryId,
  reason = 'Cancelled by administrative staff'
) {
  const entry = await prisma.$transaction(
    async (tx) => {
      const e = await tx.queueEntry.findUnique({
        where: { id: queueEntryId },
        include: {
          appointment: {
            include: {
              patient: {
                include: { user: true },
              },
              doctor: true,
            },
          },
        },
      });

      if (!e) {
        throw new Error('Queue entry not found.');
      }

      if (e.status === 'COMPLETED') {
        throw new Error(
          'Cannot cancel an already completed consultation.'
        );
      }

      await tx.queueEntry.update({
        where: { id: queueEntryId },
        data: { status: 'CANCELLED' },
      });

      await tx.appointment.update({
        where: { id: e.appointmentId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason: reason,
        },
      });

      return e;
    },
    { timeout: 15000, maxWait: 5000 }
  );

  const patient = entry.appointment?.patient?.user;

  if (patient?.id) {
    const notification = {
      title: 'Appointment Cancelled',
      message: `Your appointment (Token ${entry.tokenCode}) was cancelled. Reason: ${reason}. Please reschedule from the portal.`,
      type: 'QUEUE_UPDATE',
    };

    try {
      await prisma.notification.create({
        data: {
          userId: patient.id,
          ...notification,
        },
      });

      emitPatientNotification(patient.id, notification);
    } catch (notificationError) {
      console.warn(
        '[QueueService] Cancellation notification error:',
        notificationError.message
      );
    }

    try {
      const emailResult = await EmailService.sendPatientUpdateEmail({
        patientEmail: patient.email,
        patientName: patient.fullName,
        subject: notification.title,
        title: notification.title,
        message: notification.message,
        tokenCode: entry.tokenCode,
        doctorName: entry.appointment?.doctor?.fullName,
        appointmentDate: entry.appointment?.appointmentDate,
        slotTime: entry.appointment?.slotTime,
      });

      if (!emailResult.success) {
        console.warn(
          '[QueueService] Cancellation email failed:',
          emailResult.status
        );
      }
    } catch (emailError) {
      console.warn(
        '[QueueService] Cancellation email error:',
        emailError.message
      );
    }
  }

  try {
    await this.recalculateQueuePositions(
      entry.doctorId,
      entry.queueDate
    );
  } catch (err) {
    console.warn(
      '[QueueService] Background queue recalculation warning:',
      err.message
    );
  }

  return { success: true };
}


  /**
   * Reinsert a missed patient back into the live queue (Authorized Admin action)
   * Safely recalculates ETAs and appends to eligible queue without displacing current consult.
   */
  static async reinsertPatient(queueEntryId) {
    const result = await prisma.$transaction(
      async (tx) => {
        const entry = await tx.queueEntry.findUnique({
          where: { id: queueEntryId },
          include: {
            appointment: {
              include: {
                patient: { include: { user: true } },
                doctor: true,
              },
            },
          },
        });

        if (!entry) throw new Error('Queue entry not found.');
        if (entry.status !== 'SKIPPED') {
          throw new Error('Only skipped or missed patients can be reinserted.');
        }

        // Re-activate queue entry as WAITING
        const activeCount = await tx.queueEntry.count({
          where: {
            doctorId: entry.doctorId,
            queueDate: entry.queueDate,
            status: { in: ['WAITING', 'CALLED'] },
          },
        });

        const updated = await tx.queueEntry.update({
          where: { id: queueEntryId },
          data: {
            status: 'WAITING',
            position: activeCount + 1,
          },
        });

        await tx.appointment.update({
          where: { id: entry.appointmentId },
          data: { status: 'WAITING' },
        });

        return { updated, entry };
      },
      { timeout: 15000, maxWait: 5000 }
    );

    if (result.entry.appointment?.patient?.user?.id) {
      emitPatientNotification(result.entry.appointment.patient.user.id, {
        title: 'Queue Reinsertion Approved',
        message: `Your token ${result.entry.tokenCode} has been re-activated in the live queue.`,
        type: 'QUEUE_UPDATE',
      });
    }

    try {
      await this.recalculateQueuePositions(result.entry.doctorId, result.entry.queueDate);
    } catch (err) {
      console.warn('[QueueService] Background queue recalculation warning:', err.message);
    }

    const reinsertPatient = result.entry.appointment?.patient?.user;
    const reinsertAppointment = result.entry.appointment;

    if (reinsertPatient?.email) {
      try {
        const emailResult = await EmailService.sendPatientUpdateEmail({
          patientEmail: reinsertPatient.email,
          patientName: reinsertPatient.fullName,
          subject: 'Queue Reinsertion Approved - MediQueue AI',
          title: 'Queue Reinsertion Approved',
          message: `Your token ${result.entry.tokenCode} has been re-activated in the live queue. Please be ready when your token is called.`,
          tokenCode: result.entry.tokenCode,
          doctorName: reinsertAppointment?.doctor?.fullName,
          appointmentDate: reinsertAppointment?.appointmentDate,
          slotTime: reinsertAppointment?.slotTime,
        });

        if (!emailResult.success) {
          console.warn('[QueueService] Reinsertion email failed:', emailResult.status);
        }
      } catch (emailError) {
        console.warn('[QueueService] Reinsertion email error:', emailError.message);
      }
    }

    return result.updated;
  }
}

export default QueueService;
