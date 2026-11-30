import { Router } from 'express';
import {
  getDoctorDashboard,
  startDoctorConsultation,
  completeDoctorConsultation,
} from '../controllers/doctorController.js';
import {
  authenticateToken,
  requireRole,
} from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken, requireRole('DOCTOR'));

router.get('/dashboard', getDoctorDashboard);
router.post('/queue/:queueEntryId/start', startDoctorConsultation);
router.post(
  '/appointments/:appointmentId/complete',
  completeDoctorConsultation
);

export default router;