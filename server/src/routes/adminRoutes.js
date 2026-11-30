import { Router } from 'express';
import {
  getAdminDashboardStats,
  getAllAppointments,
  getLiveQueue,
  callQueuePatient,
  notifyQueuePatient,
  startQueueConsultation,
  completeQueueConsultation,
  noShowQueuePatient,
  cancelQueuePatient,
  reinsertQueuePatient,
  getAIPredictions,
  getDepartments,
  createDepartment,
  updateDepartment,
  getDoctors,
  createDoctor,
  createDoctorAccount,
  updateDoctorStatus,
  getEmergencies,
  createEmergency,
  resolveEmergency,
  getAllNotifications,
  broadcastAnnouncement,
  getSystemHealth,
  getReports,
  getHospitalSettings,
  updateHospitalSettings,
} from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Strictly enforce ADMIN authorization for all endpoints
router.use(authenticateToken, requireRole('ADMIN'));

// 1. Overview Dashboard
router.get('/dashboard-stats', getAdminDashboardStats);

// 2. Appointments
router.get('/appointments', getAllAppointments);

// 3. Live Queue
router.get('/queue', getLiveQueue);
router.post('/queue/:queueEntryId/call', callQueuePatient);
router.post('/queue/:queueEntryId/notify', notifyQueuePatient);
router.post('/queue/:queueEntryId/start', startQueueConsultation);
router.post('/queue/appointments/:appointmentId/complete', completeQueueConsultation);
router.post('/queue/:queueEntryId/noshow', noShowQueuePatient);
router.post('/queue/:queueEntryId/cancel', cancelQueuePatient);
router.post('/queue/:queueEntryId/reinsert', reinsertQueuePatient);

// 4. AI Predictions
router.get('/predictions', getAIPredictions);

// 5. Departments
router.get('/departments', getDepartments);
router.post('/departments', createDepartment);
router.patch('/departments/:id', updateDepartment);

// 6. Doctors & Staff
router.get('/doctors', getDoctors);
router.post('/doctors', createDoctor);
router.post('/doctors/:id/account', createDoctorAccount);
router.patch('/doctors/:id/status', updateDoctorStatus);

// 7. Emergencies
router.get('/emergencies', getEmergencies);
router.post('/emergencies', createEmergency);
router.patch('/emergencies/:id/resolve', resolveEmergency);

// 8. Notifications
router.get('/notifications', getAllNotifications);
router.post('/notifications/broadcast', broadcastAnnouncement);

// 9. System Health
router.get('/system-health', getSystemHealth);

// 10. Reports
router.get('/reports', getReports);

// 11. Operational Settings
router.get('/settings', getHospitalSettings);
router.post('/settings', updateHospitalSettings);

export default router;
