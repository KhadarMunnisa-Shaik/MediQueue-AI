import { Router } from 'express';
import {
  getPublicDepartments,
  getDoctorAvailability,
  bookAppointment,
  getPatientDashboard,
  checkInPatient,
  cancelAppointment,
} from '../controllers/patientController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Publicly visible to logged-in patients or visitors
router.get('/departments', getPublicDepartments);
router.get('/doctors/:doctorId/availability', getDoctorAvailability);

// Strictly protected Patient routes
router.use(authenticateToken, requireRole('PATIENT'));

router.post('/appointments', bookAppointment);
router.get('/dashboard', getPatientDashboard);
router.post('/appointments/:appointmentId/check-in', checkInPatient);
router.post('/appointments/:appointmentId/cancel', cancelAppointment);

export default router;
