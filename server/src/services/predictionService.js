import prisma from '../utils/prisma.js';
import MLModelService from './mlModelService.js';

export class PredictionService {
  /**
   * Calculate dynamic waiting time for a given position in a doctor's queue.
   * Integrates Random Forest Regression with cold-start heuristic fallback.
   */
  static async calculateWaitTime({ doctorId, position, appointmentId = null }) {
    if (position <= 0) {
      return {
        estimatedWaitMinutes: 0,
        expectedConsultTime: new Date(),
        patientsAhead: 0,
        confidenceScore: 0.95,
        modelUsed: 'RANDOM_FOREST_REGRESSOR_V2',
        calculationBasis: 'Patient is next in line or already called.',
      };
    }

    try {
      const doctor = await prisma.doctor.findUnique({
        where: { id: doctorId },
        include: {
          department: true,
        },
      });

      if (!doctor) {
        // Fallback default
        const fallbackWait = position * 15;
        return {
          estimatedWaitMinutes: fallbackWait,
          expectedConsultTime: new Date(Date.now() + fallbackWait * 60000),
          patientsAhead: position - 1,
          confidenceScore: 0.60,
          modelUsed: 'HEURISTIC_COLD_START_FALLBACK',
          calculationBasis: 'Fallback: default 15 min per patient ahead.',
        };
      }

      // Check for any ongoing consultation to determine remaining time
      const ongoingConsult = await prisma.consultation.findFirst({
        where: {
          doctorId,
          endedAt: null,
        },
        orderBy: { startedAt: 'desc' },
      });

      const avgMinutes = doctor.avgConsultMinutes || doctor.department?.avgConsultMinutes || 15;
      let ongoingRemainingMinutes = 0;

      if (ongoingConsult) {
        const elapsedMinutes = Math.floor((Date.now() - new Date(ongoingConsult.startedAt).getTime()) / 60000);
        ongoingRemainingMinutes = Math.max(2, avgMinutes - elapsedMinutes);
      }

      // Active doctor operational delay
      const doctorDelay = doctor.currentDelayMinutes || 0;

      // Active emergency events affecting this department/hospital
      const activeEmergencies = await prisma.emergencyEvent.findMany({
        where: {
          hospitalId: doctor.hospitalId,
          isActive: true,
          OR: [
            { departmentId: doctor.departmentId },
            { departmentId: null },
          ],
        },
      });

      const emergencyDelay = activeEmergencies.reduce((acc, curr) => acc + (curr.delayImpactMinutes || 0), 0);
      const patientsAhead = Math.max(0, position - 1);
      const now = new Date();

      // Invoke Random Forest Model
      const mlResult = MLModelService.predict({
        patientsAhead,
        historicalAvg: avgMinutes,
        currentDelay: doctorDelay,
        hourOfDay: now.getHours(),
        isWeekend: now.getDay() === 0 || now.getDay() === 6,
        emergencyOffset: emergencyDelay,
      });

      const totalEstimatedWaitMinutes = Math.max(0, mlResult.predictedMinutes + ongoingRemainingMinutes);
      const expectedConsultTime = new Date(Date.now() + totalEstimatedWaitMinutes * 60000);

      const result = {
        estimatedWaitMinutes: totalEstimatedWaitMinutes,
        expectedConsultTime,
        patientsAhead,
        confidenceScore: mlResult.confidence,
        modelUsed: mlResult.modelType,
        mae: mlResult.mae,
        calculationBasis: `Random Forest (${mlResult.decisionTreesUsed} trees, MAE: ${mlResult.mae}m): ${patientsAhead} ahead @ ${avgMinutes}m avg + ongoing (${ongoingRemainingMinutes}m) + delay (${doctorDelay}m) + emergency (${emergencyDelay}m).`,
      };

      // Record prediction history if appointmentId provided
      if (appointmentId) {
        try {
          await prisma.predictionHistory.create({
            data: {
              appointmentId,
              algorithm: result.modelUsed || 'RANDOM_FOREST_REGRESSOR_V2',
              predictedWaitMinutes: totalEstimatedWaitMinutes,
              patientsAheadCount: patientsAhead,
              doctorDelayApplied: doctorDelay + emergencyDelay,
              confidenceScore: result.confidenceScore,
            },
          });
        } catch (predErr) {
          console.warn('[PredictionHistory Warning]:', predErr.message);
        }
      }

      return result;
    } catch (err) {
      console.error('[PredictionService Error]:', err);
      const fallbackWait = position * 15;
      return {
        estimatedWaitMinutes: fallbackWait,
        expectedConsultTime: new Date(Date.now() + fallbackWait * 60000),
        patientsAhead: Math.max(0, position - 1),
        confidenceScore: 0.50,
        calculationBasis: 'Error fallback: 15 minutes per patient ahead.',
      };
    }
  }

  /**
   * Periodically updates doctor average consultation duration based on real completed consultations.
   */
  static async updateDoctorHistoricalAverage(doctorId) {
    try {
      const recentConsultations = await prisma.consultation.findMany({
        where: {
          doctorId,
          durationMinutes: { not: null },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      if (recentConsultations.length >= 3) {
        const sum = recentConsultations.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
        const newAvg = Math.round(sum / recentConsultations.length);
        if (newAvg >= 5 && newAvg <= 60) {
          await prisma.doctor.update({
            where: { id: doctorId },
            data: { avgConsultMinutes: newAvg },
          });
        }
      }
    } catch (err) {
      console.error('[UpdateDoctorHistoricalAverage Error]:', err.message);
    }
  }
}

export default PredictionService;
