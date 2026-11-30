import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { registerPatient, login, getProfile, updateProfile, provisionAdmin, verifyPatientEmail, resendVerificationEmail } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

const registrationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many registration attempts. Please try again later.' },
});

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many verification attempts. Please try again later.' },
});

const resendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many resend requests. Please try again later.' },
});

router.post('/register', registrationLimiter, registerPatient);
router.post('/verify-email', verificationLimiter, verifyPatientEmail);
router.post('/resend-verification', resendLimiter, resendVerificationEmail);
router.post('/login', login);
router.get('/me', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);
router.post('/provision-admin', provisionAdmin);

export default router;
