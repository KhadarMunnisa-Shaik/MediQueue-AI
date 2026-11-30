
import prisma from '../utils/prisma.js';
import EmailService from './emailService.js';

let schedulerInterval = null;
let isChecking = false;

const INTERVAL_MS = 15 * 60 * 1000;
const REMINDER_WINDOW_START_MS = 23 * 60 * 60 * 1000;
const REMINDER_WINDOW_END_MS = 25 * 60 * 60 * 1000;

const checkAppointmentReminders = async () => {
  if (isChecking) return;
  isChecking = true;

  try {
    const now = new Date();

    // Fetch appointments covering today and the next two calendar days.
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    const endDate = new Date(
      startOfToday.getTime() + 3 * 24 * 60 * 60 * 1000
    );

    const eligibleAppointments = await prisma.appointment.findMany({
      where: {
        appointmentDate: {
          gte: startOfToday,
          lt: endDate,
        },
        status: { in: ['BOOKED', 'WAITING'] },
        reminderSent: false,
      },
      include: {
        patient: { include: { user: true } },
        doctor: true,
        queueEntry: true,
      },
      take: 100,
    });

    for (const appt of eligibleAppointments) {
      try {
        const patient = appt.patient?.user;

        if (!patient?.email) continue;

        // appointmentDate is date-only; slotTime contains HH:mm.
        // Interpret the combined appointment time as India Standard Time.
        const dateString = appt.appointmentDate
          .toISOString()
          .slice(0, 10);

        const appointmentDateTime = new Date(
          `${dateString}T${appt.slotTime}:00+05:30`
        );

        if (Number.isNaN(appointmentDateTime.getTime())) {
          console.warn(
            `[ReminderScheduler] Invalid date/time for appointment ${appt.id}`
          );
          continue;
        }

        const timeUntilAppointment =
          appointmentDateTime.getTime() - now.getTime();

        // Send the reminder approximately 24 hours before the appointment.
        if (
          timeUntilAppointment < REMINDER_WINDOW_START_MS ||
          timeUntilAppointment > REMINDER_WINDOW_END_MS
        ) {
          continue;
        }

        const result = await EmailService.sendAppointmentReminder({
          patientEmail: patient.email,
          patientName: patient.fullName,
          tokenCode: appt.queueEntry?.tokenCode || 'Pending',
          doctorName: appt.doctor?.fullName || 'Assigned Specialist',
          appointmentDate: appt.appointmentDate,
          slotTime: appt.slotTime,
        });

        if (result?.success) {
          await prisma.appointment.update({
            where: { id: appt.id },
            data: { reminderSent: true },
          });

          console.log(
            `[ReminderScheduler] Reminder accepted for appointment ${appt.id}.`
          );
        } else {
          console.warn(
            `[ReminderScheduler] Reminder failed for appointment ${appt.id}:`,
            result?.status || 'Unknown email error'
          );
        }
      } catch (appointmentError) {
        console.warn(
          `[ReminderScheduler] Could not process appointment ${appt.id}:`,
          appointmentError.message
        );
      }
    }
  } catch (err) {
    console.warn(
      '[ReminderScheduler] Periodic check failed:',
      err.message
    );
  } finally {
    isChecking = false;
  }
};

export const startReminderScheduler = () => {
  if (schedulerInterval) return;

  console.log(
    '[ReminderScheduler] Automated appointment reminder service initialized.'
  );

  // Check once at startup, then repeat every 15 minutes.
  void checkAppointmentReminders();
  schedulerInterval = setInterval(
    checkAppointmentReminders,
    INTERVAL_MS
  );
};

export default startReminderScheduler;
