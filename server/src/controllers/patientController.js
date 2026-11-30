import prisma from '../utils/prisma.js';
import QueueService from '../services/queueService.js';
import PredictionService from '../services/predictionService.js';
import EmailService from '../services/emailService.js';
import { emitQueueUpdate, emitPatientNotification } from '../utils/socket.js';

export const getPublicDepartments = async (req, res, next) => {
  try {
    const departments = await prisma.department.findMany({
      where: { isActive: true },
      include: {
        hospital: { select: { name: true, code: true } },
        doctors: {
          where: { isActive: true },
          select: {
            id: true,
            fullName: true,
            specialization: true,
            roomNumber: true,
            status: true,
            avgConsultMinutes: true,
            currentDelayMinutes: true,
          },
        },
      },
    });

    res.json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
};

export const getDoctorAvailability = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query; // YYYY-MM-DD

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
      include: {
        department: true,
        schedules: true,
      },
    });

    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found.' });
    }

    const dateStr = date ? String(date).slice(0, 10) : new Date().toLocaleDateString('en-CA');
    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        doctorId,
        appointmentDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: { notIn: ['CANCELLED'] },
      },
      select: { slotTime: true },
    });

    const bookedSlots = bookedAppointments.map((a) => a.slotTime);

    // Default time slots from 09:00 to 16:30 every 30 mins
    // Appointment slots available 24 hours a day, every 30 minutes
    const standardSlots = Array.from({ length: 48 }, (_, index) => {
    const totalMinutes = index * 30;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
});

    const availableSlots = standardSlots.map((time) => ({
      time,
      isAvailable: !bookedSlots.includes(time),
    }));

    res.json({
      success: true,
      data: {
        doctor: {
          id: doctor.id,
          fullName: doctor.fullName,
          specialization: doctor.specialization,
          status: doctor.status,
          avgConsultMinutes: doctor.avgConsultMinutes,
          currentDelayMinutes: doctor.currentDelayMinutes,
          departmentName: doctor.department?.name,
        },
        date: dateStr,
        slots: availableSlots,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, departmentId, appointmentDate, slotTime, reason } = req.body;
    const patientId = req.user.patientId;

    if (!patientId) {
      return res.status(403).json({
        success: false,
        message: 'Only registered patients can book appointments.',
      });
    }

    if (!doctorId || !departmentId || !appointmentDate || !slotTime) {
      return res.status(400).json({
        success: false,
        message: 'Doctor, department, appointment date, and slot time are required.',
      });
    }

    const doctor = await prisma.doctor.findUnique({
      where: { id: doctorId },
    });

    if (!doctor || !doctor.isActive || doctor.status !== 'AVAILABLE') {
      return res.status(400).json({
        success: false,
        message: `This doctor is currently unavailable (${doctor?.status?.replace('_', ' ') || 'Inactive'}). Please choose another available specialist.`,
      });
    }

    const dateOnly = String(appointmentDate).slice(0, 10);
    const parsedDate = new Date(`${dateOnly}T00:00:00.000Z`);
    const endOfParsedDate = new Date(`${dateOnly}T23:59:59.999Z`);

    const result = await prisma.$transaction(
      async (tx) => {
      // 1. Check for slot conflict
      const existingSlot = await tx.appointment.findFirst({
        where: {
          doctorId,
          appointmentDate: {
            gte: parsedDate,
            lte: endOfParsedDate,
          },
          slotTime,
          status: { notIn: ['CANCELLED'] },
        },
      });

      if (existingSlot) {
        throw new Error('This time slot is already booked. Please choose another slot.');
      }

      // 2. Check for duplicate appointment by same patient on same date for same doctor
      const duplicatePatientAppt = await tx.appointment.findFirst({
        where: {
          patientId,
          doctorId,
          appointmentDate: {
            gte: parsedDate,
            lte: endOfParsedDate,
          },
          status: { notIn: ['CANCELLED', 'COMPLETED'] },
        },
      });

      if (duplicatePatientAppt) {
        throw new Error('You already have an active appointment with this doctor on the selected date.');
      }

      // Generate unique appointment number
      const dateStr = parsedDate.toISOString().slice(0, 10).replace(/-/g, '');
      const count = await tx.appointment.count({
        where: { appointmentDate: parsedDate },
      });
      const appointmentNo = `APT-${dateStr}-${String(count + 1).padStart(4, '0')}`;

      // 3. Create appointment
      const newAppointment = await tx.appointment.create({
        data: {
          appointmentNo,
          patientId,
          departmentId,
          doctorId,
          appointmentDate: parsedDate,
          slotTime,
          reason,
          status: 'BOOKED',
        },
      });

      // 4. Pre-allocate queue token in transaction
      const { tokenNumber, tokenCode } = await QueueService.allocateToken(tx, doctorId, parsedDate);

      // Estimate position
      const queuePosition = tokenNumber;
      const initialWaitMinutes = (queuePosition - 1) * 15;

      const queueEntry = await tx.queueEntry.create({
        data: {
          appointmentId: newAppointment.id,
          doctorId,
          tokenNumber,
          tokenCode,
          queueDate: parsedDate,
          status: 'WAITING',
          position: queuePosition,
          patientsAhead: Math.max(0, queuePosition - 1),
          estimatedWaitMinutes: initialWaitMinutes,
          expectedConsultTime: new Date(Date.now() + initialWaitMinutes * 60000),
        },
      });

      // Create notification
      await tx.notification.create({
        data: {
          userId: req.user.id,
          title: 'Appointment Confirmed',
          message: `Your appointment (${appointmentNo}) is confirmed with Token ${tokenCode}.`,
          type: 'BOOKING',
        },
      });

      return { appointment: newAppointment, queueEntry };
    },
    {
      maxWait: 10000,
      timeout: 15000,
    }
  );

    // Fetch related doctor and dept info for email
    const fullAppt = await prisma.appointment.findUnique({
      where: { id: result.appointment.id },
      include: {
        patient: { include: { user: true } },
        doctor: true,
        department: true,
      },
    });

    // Send transactional booking confirmation email
    let emailStatus = 'PENDING';
    if (fullAppt?.patient?.user?.email) {
      const emailResult = await EmailService.sendBookingConfirmation({
        patientEmail: fullAppt.patient.user.email,
        patientName: fullAppt.patient.user.fullName,
        appointmentNo: fullAppt.appointmentNo,
        departmentName: fullAppt.department.name,
        doctorName: fullAppt.doctor.fullName,
        appointmentDate: fullAppt.appointmentDate,
        slotTime: fullAppt.slotTime,
        tokenCode: result.queueEntry.tokenCode,
        estimatedWaitMinutes: result.queueEntry.estimatedWaitMinutes,
      });

      emailStatus = emailResult.status;
    }

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      data: {
        ...result,
        emailDeliveryStatus: emailStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getPatientDashboard = async (req, res, next) => {
  try {
    const patientId = req.user.patientId;
    if (!patientId) {
      return res.status(403).json({ success: false, message: 'Patient profile not found.' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingAppointments = await prisma.appointment.findMany({
      where: {
        patientId,
        appointmentDate: { gte: today },
        status: { notIn: ['CANCELLED', 'COMPLETED'] },
      },
      include: {
        doctor: {
          select: {
            fullName: true,
            specialization: true,
            roomNumber: true,
            status: true,
            currentDelayMinutes: true,
          },
        },
        department: { select: { name: true, code: true } },
        queueEntry: true,
      },
      orderBy: [{ appointmentDate: 'asc' }, { slotTime: 'asc' }],
    });

    const appointmentHistory = await prisma.appointment.findMany({
      where: {
        patientId,
        OR: [
          { appointmentDate: { lt: today } },
          { status: { in: ['COMPLETED', 'CANCELLED'] } },
        ],
      },
      include: {
        doctor: { select: { fullName: true, specialization: true } },
        department: { select: { name: true } },
        queueEntry: true,
        consultation: true,
      },
      orderBy: { appointmentDate: 'desc' },
      take: 10,
    });

    // Current local hospital date range
    const todayStr = new Date().toLocaleDateString('en-CA');
    const startOfToday = new Date(`${todayStr}T00:00:00.000Z`);
    const endOfToday = new Date(`${todayStr}T23:59:59.999Z`);

    const allNotifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Filter operational messages strictly belonging to today
    const todayOperationalNotifications = allNotifications.filter((n) => {
      const created = new Date(n.createdAt);
      return created >= startOfToday && created <= endOfToday;
    });

    // Check for active emergency events affecting any of the patient's booked departments/hospitals
    const activeEmergencies = await prisma.emergencyEvent.findMany({
      where: { isActive: true },
      include: { department: { select: { id: true, name: true } } },
    });

    res.json({
      success: true,
      data: {
        upcomingAppointments,
        appointmentHistory,
        notifications: todayOperationalNotifications,
        allNotifications,
        activeEmergencies,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const checkInPatient = async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const patientId = req.user.patientId;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment || appointment.patientId !== patientId) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found or unauthorized.',
      });
    }

    const updated = await QueueService.checkInAppointment(appointmentId);

    res.json({
      success: true,
      message: 'Checked in successfully! You are now in the live queue.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

export const cancelAppointment = async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const { reason } = req.body;
    const patientId = req.user.patientId;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        queueEntry: true,
        patient: {
          include: { user: true },
        },
        doctor: true,
      },
    });

    if (!appointment || appointment.patientId !== patientId) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (['COMPLETED', 'CANCELLED'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment that is already ${appointment.status}.`,
      });
    }

    const cancellationReason = reason || 'Cancelled by patient';

    await prisma.$transaction(async (tx) => {
      await tx.appointment.update({
        where: { id: appointmentId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancellationReason,
        },
      });

      if (appointment.queueEntry) {
        await tx.queueEntry.update({
          where: { id: appointment.queueEntry.id },
          data: { status: 'CANCELLED' },
        });

        await QueueService.recalculateQueuePositions(
          appointment.doctorId,
          appointment.appointmentDate,
          tx
        );
      }

      // Persist the cancellation notification for the Patient Dashboard.
      await tx.notification.create({
        data: {
          userId: appointment.patient.user.id,
          title: 'Appointment Cancelled',
          message: `Your appointment (${appointment.appointmentNo}) has been cancelled. Reason: ${cancellationReason}.`,
          type: 'QUEUE_UPDATE',
        },
      });
    });

    const patient = appointment.patient?.user;

    const notification = {
      title: 'Appointment Cancelled',
      message: `Your appointment (${appointment.appointmentNo}) has been cancelled. Reason: ${cancellationReason}.`,
      type: 'QUEUE_UPDATE',
    };

    // Send a live update and email without undoing the cancellation.
    if (patient?.id) {
      try {
        emitPatientNotification(patient.id, notification);
      } catch (notificationError) {
        console.warn(
          '[PatientController] Cancellation live notification failed:',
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
          tokenCode: appointment.queueEntry?.tokenCode || 'Not assigned',
          doctorName: appointment.doctor?.fullName,
          appointmentDate: appointment.appointmentDate,
          slotTime: appointment.slotTime,
        });

        if (!emailResult.success) {
          console.warn(
            '[PatientController] Cancellation email failed:',
            emailResult.status
          );
        }
      } catch (emailError) {
        console.warn(
          '[PatientController] Cancellation email error:',
          emailError.message
        );
      }
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully.',
    });
  } catch (err) {
    next(err);
  }
};

