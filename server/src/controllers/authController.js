import bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'node:crypto';
import EmailService from '../services/emailService.js';
import prisma from '../utils/prisma.js';
import { generateToken } from '../middleware/auth.js';

export const registerPatient = async (req, res, next) => {
  try {
    const { email, password, fullName, phone, dateOfBirth, gender, bloodGroup, emergencyContact } = req.body;

    if (!email || !password || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, and full name are required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = randomBytes(32).toString('hex');
    const verificationHash = createHash('sha256').update(verificationToken).digest('hex');
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const uhidNumber = Math.floor(100000 + Math.random() * 900000);
    const uhid = `MQ-PT-${uhidNumber}`;

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          password: hashedPassword,
          fullName: fullName.trim(),
          phone: phone ? phone.trim() : null,
          role: 'PATIENT',
          emailVerified: false,
          emailVerificationToken: verificationHash,
          emailVerificationExpires: verificationExpiry,
        },
      });

      const patient = await tx.patient.create({
        data: {
          userId: user.id,
          uhid,
          dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
          gender: gender || null,
          bloodGroup: bloodGroup || null,
          emergencyContact: emergencyContact || null,
        },
      });

      return { user, patient };
    });

    const emailResult = await EmailService.sendVerificationEmail({
      patientEmail: result.user.email,
      patientName: result.user.fullName,
      verificationToken,
    });

    res.status(201).json({
      success: true,
      message: emailResult.success
        ? 'Registration successful. Please check your email to verify your account. The link expires in 24 hours.'
        : 'Your account was created, but the verification email could not be sent. Please use Resend Verification on the login page.',
      data: {
        email: result.user.email,
        emailSent: Boolean(emailResult.success),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyPatientEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'A valid verification token is required.',
      });
    }

    const verificationHash = createHash('sha256').update(token).digest('hex');

    const user = await prisma.user.findUnique({
      where: { emailVerificationToken: verificationHash },
    });

    if (
      !user ||
      user.role !== 'PATIENT' ||
      !user.emailVerificationExpires ||
      user.emailVerificationExpires <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'This verification link is invalid or expired. Please request a new one.',
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    res.json({
      success: true,
      message: 'Email verified successfully. You can now log in.',
    });
  } catch (err) {
    next(err);
  }
};

export const resendVerificationEmail = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').toLowerCase().trim();

    const genericResponse = {
      success: true,
      message: 'If an unverified patient account exists for this email, a verification link will be sent.',
    };

    if (!normalizedEmail) {
      return res.json(genericResponse);
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || user.role !== 'PATIENT' || user.emailVerified) {
      return res.json(genericResponse);
    }

    const verificationToken = randomBytes(32).toString('hex');
    const verificationHash = createHash('sha256').update(verificationToken).digest('hex');
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: verificationHash,
        emailVerificationExpires: verificationExpiry,
      },
    });

    await EmailService.sendVerificationEmail({
      patientEmail: user.email,
      patientName: user.fullName,
      verificationToken,
    });

    res.json(genericResponse);
  } catch (err) {
    next(err);
  }
};
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        patient: true,
        doctor: true,
        hospital: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.role === 'PATIENT' && !user.emailVerified) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email before signing in.',
      });
    }

    const tokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.role === 'PATIENT' ? user.emailVerified === true : true,
      hospitalId: user.hospitalId,
      patientId: user.patient?.id || null,
      doctorId: user.doctor?.id || null,
      uhid: user.patient?.uhid || null,
    };

    const token = generateToken(tokenPayload);

    const isProfileComplete = Boolean(
      user.patient?.isProfileComplete ||
      (user.fullName &&
        user.phone &&
        user.patient?.dateOfBirth &&
        user.patient?.gender &&
        user.patient?.emergencyContact &&
        user.patient?.address)
    );

    res.json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          hospitalId: user.hospitalId,
          patientId: user.patient?.id,
          doctorId: user.doctor?.id || null,
          uhid: user.patient?.uhid,
          isProfileComplete,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        patient: true,
        doctor: true,
        hospital: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { password, ...safeUser } = user;
    const isProfileComplete = Boolean(
      safeUser.patient?.isProfileComplete ||
      (safeUser.fullName &&
        safeUser.phone &&
        safeUser.patient?.dateOfBirth &&
        safeUser.patient?.gender &&
        safeUser.patient?.emergencyContact &&
        safeUser.patient?.address)
    );

    res.json({
      success: true,
      data: {
        ...safeUser,
        isProfileComplete,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { fullName, phone, dateOfBirth, gender, bloodGroup, address, emergencyContact } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { patient: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Verify profile completion criteria (fullName, phone, dateOfBirth, gender, address, emergencyContact)
    const isComplete = Boolean(
      (fullName || user.fullName) &&
      (phone || user.phone) &&
      (dateOfBirth || user.patient?.dateOfBirth) &&
      (gender || user.patient?.gender) &&
      (emergencyContact || user.patient?.emergencyContact) &&
      (address || user.patient?.address)
    );

    const updated = await prisma.$transaction(
      async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: user.id },
          data: {
            ...(fullName && { fullName: fullName.trim() }),
            ...(phone && { phone: phone.trim() }),
          },
        });

        let updatedPatient = null;
        if (user.patient) {
          updatedPatient = await tx.patient.update({
            where: { id: user.patient.id },
            data: {
              ...(dateOfBirth && { dateOfBirth: new Date(dateOfBirth) }),
              ...(gender && { gender }),
              ...(bloodGroup && { bloodGroup }),
              ...(address && { address: address.trim() }),
              ...(emergencyContact && { emergencyContact: emergencyContact.trim() }),
              isProfileComplete: isComplete,
            },
          });
        }

        return { user: updatedUser, patient: updatedPatient };
      },
      { timeout: 15000, maxWait: 5000 }
    );

    const { password, ...safeUser } = updated.user;
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        ...safeUser,
        patient: updated.patient,
        isProfileComplete: isComplete,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Secure provision endpoint for administrators (protected by bootstrap key or existing admin)
export const provisionAdmin = async (req, res, next) => {
  try {
    const { email, password, fullName, phone, hospitalCode, bootstrapKey } = req.body;

    // Check bootstrap key or if caller is already ADMIN
    const validBootstrap = process.env.ADMIN_BOOTSTRAP_KEY;
    const isCallerAdmin = req.user?.role === 'ADMIN';

    if (!isCallerAdmin && (!validBootstrap || !bootstrapKey || bootstrapKey !== validBootstrap)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Valid bootstrap authorization required to provision an admin.',
      });
    }

    if (!email || !password || !fullName) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, and full name are required.',
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this email already exists.',
      });
    }

    let hospital = null;
    if (hospitalCode) {
      hospital = await prisma.hospital.findUnique({
        where: { code: hospitalCode },
      });
    } else {
      hospital = await prisma.hospital.findFirst();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const adminUser = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        fullName: fullName.trim(),
        phone: phone ? phone.trim() : null,
        role: 'ADMIN',
        emailVerified: true,
        hospitalId: hospital?.id || null,
      },
    });

    const { password: _, ...safeAdmin } = adminUser;
    res.status(201).json({
      success: true,
      message: 'Hospital Administrator provisioned successfully.',
      data: safeAdmin,
    });
  } catch (err) {
    next(err);
  }
};
