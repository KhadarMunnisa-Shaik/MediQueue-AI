import prisma from '../utils/prisma.js';
import QueueService from '../services/queueService.js';

const getAuthenticatedDoctor = async (req) => {
  const doctorId = req.user?.doctorId;
  const userId = req.user?.id;

  if (!doctorId || !userId) return null;

  return prisma.doctor.findFirst({
    where: {
      id: doctorId,
      userId,
      isActive: true,
    },
    include: {
      department: true,
    },
  });
};

export const getDoctorDashboard = async (req, res, next) => {
  try {
    const doctor = await getAuthenticatedDoctor(req);

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: 'Doctor account is not linked or is inactive.',
      });
    }

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const queue = await prisma.queueEntry.findMany({
      where: {
        doctorId: doctor.id,
        queueDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        appointment: {
          include: {
            patient: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                    phone: true,
                  },
                },
              },
            },
            department: true,
            consultation: true,
          },
        },
      },
      orderBy: [
        { position: 'asc' },
        { tokenNumber: 'asc' },
      ],
    });

    const counts = {
      total: queue.length,
      waiting: queue.filter(q => q.status === 'WAITING').length,
      called: queue.filter(q => q.status === 'CALLED').length,
      consulting: queue.filter(q => q.status === 'CONSULTING').length,
      completed: queue.filter(q => q.status === 'COMPLETED').length,
    };

    return res.json({
      success: true,
      data: {
        doctor,
        counts,
        queue,
        date: startOfDay,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const startDoctorConsultation = async (req, res, next) => {
  try {
    const doctor = await getAuthenticatedDoctor(req);

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: 'Doctor account is not linked or is inactive.',
      });
    }

    const { queueEntryId } = req.params;

    const entry = await prisma.queueEntry.findFirst({
      where: {
        id: queueEntryId,
        doctorId: doctor.id,
      },
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'Queue entry not found in your queue.',
      });
    }

    if (entry.status !== 'CALLED') {
      return res.status(409).json({
        success: false,
        message: 'The patient must be called by Admin before consultation starts.',
      });
    }

    const result = await QueueService.startConsultation(queueEntryId);

    return res.json({
      success: true,
      message: 'Consultation started.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const completeDoctorConsultation = async (req, res, next) => {
  try {
    const doctor = await getAuthenticatedDoctor(req);

    if (!doctor) {
      return res.status(403).json({
        success: false,
        message: 'Doctor account is not linked or is inactive.',
      });
    }

    const { appointmentId } = req.params;
    const {
      notes = '',
      diagnosis = '',
      prescription = '',
    } = req.body || {};

    const entry = await prisma.queueEntry.findFirst({
      where: {
        appointmentId,
        doctorId: doctor.id,
      },
      include: {
        appointment: {
          include: {
            consultation: true,
          },
        },
      },
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found in your queue.',
      });
    }

    if (entry.status !== 'CONSULTING') {
      return res.status(409).json({
        success: false,
        message: 'Only an active consultation can be completed.',
      });
    }

    if (
      !entry.appointment.consultation ||
      entry.appointment.consultation.endedAt
    ) {
      return res.status(409).json({
        success: false,
        message: 'Consultation is not active or has already been completed.',
      });
    }

    const result = await QueueService.completeConsultation(
      appointmentId,
      String(notes).slice(0, 5000),
      String(diagnosis).slice(0, 2000),
      String(prescription).slice(0, 5000)
    );

    return res.json({
      success: true,
      message: 'Consultation completed successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};