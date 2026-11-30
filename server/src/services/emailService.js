/**
 * MediQueue AI Transactional Email & Reminder Dispatcher Service
 * Integrates with Gmail SMTP (Nodemailer, Port 465 SSL) with safe Resend API fallback.
 * Automatically runs in local simulation mode during automated tests or if unconfigured.
 */

import nodemailer from 'nodemailer';
import prisma from '../utils/prisma.js';

/**
 * Checks whether the service is executing inside a test runner or dry-run mode.
 * Evaluated at method-call time before any network operation is attempted.
 */
function isTestOrDryRun() {
  if (process.env.NODE_ENV === 'test' || process.env.EMAIL_TEST_MODE === 'true' || process.env.EMAIL_DRY_RUN === 'true') {
    return true;
  }
  if (process.execArgv.includes('--test') || process.execArgv.includes('--test-only')) {
    return true;
  }
  return false;
}

/**
 * Allows patient notifications only after the account email is verified.
 * Automated tests retain their existing simulation behavior.
 */
async function ensureVerifiedPatientEmail(patientEmail) {
  if (isTestOrDryRun()) return true;
  if (!patientEmail || typeof patientEmail !== 'string') return false;

  try {
    const user = await prisma.user.findUnique({
      where: { email: patientEmail.toLowerCase().trim() },
      select: { role: true, emailVerified: true },
    });

    return Boolean(user && user.role === 'PATIENT' && user.emailVerified === true);
  } catch (error) {
    console.error('[EmailService] Patient verification check failed:', error.message);
    return false;
  }
}
/**
 * Checks whether an SMTP error indicates an ambiguous failure where the message
 * may have already been transmitted or accepted by the remote mail server.
 * In such cases, fallback is STRICTLY SUPPRESSED to prevent duplicate emails.
 */
function isAmbiguousSmtpFailure(err) {
  if (!err) return false;

  const code = (err.code || '').toUpperCase();
  const command = (err.command || '').toUpperCase();
  const msg = (err.message || '').toUpperCase();

  // Network/socket failures where delivery outcome may be uncertain
  const ambiguousCodes = [
    'ECONNRESET',
    'ETIMEDOUT',
    'ESOCKET',
    'EPIPE',
    'ECONNECTION',
  ];

  if (ambiguousCodes.includes(code)) {
    return true;
  }

  // Failure during SMTP message transmission or server response
  if (
    command === 'DATA' ||
    command === 'DOT' ||
    command === 'END'
  ) {
    return true;
  }

  // Timeout or connection loss while SMTP delivery is in progress
  if (
    msg.includes('GREETING TIMEOUT') ||
    msg.includes('SOCKET TIMEOUT') ||
    msg.includes('RESPONSE TIMEOUT') ||
    msg.includes('CONNECTION CLOSED') ||
    msg.includes('CONNECTION LOST')
  ) {
    return true;
  }

  return false;
}

/**
 * Shared internal email transport dispatcher.
 * Handles Gmail SMTP (Port 465 SSL), duplicate-safe fallback, and test simulation.
 */
async function dispatchEmail({ to, subject, html, text }) {
  // 1. Intercept test mode or dry run before any network client is touched
  if (isTestOrDryRun()) {
    console.log(`[EmailService] (Test/Simulation Mode): Suppressed live email to ${to}. Subject: "${subject}"`);
    return {
      success: true,
      status: 'SIMULATED_LOCAL',
      message: `Simulated local delivery to ${to}`,
    };
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const resendApiKey = process.env.RESEND_API_KEY || process.env.EMAIL_API_KEY;
  const fromAddress = process.env.EMAIL_FROM || (smtpUser ? `MediQueue AI <${smtpUser}>` : 'appointments@mediqueue.ai');

  // 2. Primary Provider: Gmail SMTP (Port 465 SSL)
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true, // Port 465 requires secure: true
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        connectionTimeout: 10000,
        greetingTimeout: 5000,
        socketTimeout: 15000,
      });

      const info = await transporter.sendMail({
        from: `MediQueue AI <${smtpUser}>`,
        to,
        subject,
        html,
        text: text || undefined,
      });

      return {
        success: true,
        status: 'ACCEPTED_BY_PROVIDER',
        messageId: info.messageId,
      };
    } catch (smtpErr) {
      console.error('[EmailService Gmail SMTP Error]:', smtpErr.message);

      // Check if the error is ambiguous (e.g. ECONNRESET, ETIMEDOUT).
      // Fallback is suppressed to prevent sending duplicate emails.
      if (isAmbiguousSmtpFailure(smtpErr)) {
        console.warn('[EmailService] SMTP error is ambiguous (connection reset or timeout). Suppressing Resend fallback to avoid duplicates.');
        return {
          success: false,
          status: 'TIMEOUT_OR_RESET',
          error: smtpErr.message,
        };
      }

      // Only use Resend when Gmail clearly rejected authentication
      // before accepting the message. Otherwise, avoid possible duplicates.
      const isSafePreSendFailure =
        smtpErr.code === 'EAUTH' &&
        smtpErr.command === 'AUTH' &&
        smtpErr.responseCode === 535;

      if (resendApiKey && isSafePreSendFailure) {
        console.log('[EmailService] Attempting fallback to Resend API after deterministic SMTP failure...');
        try {
          const resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
              to: Array.isArray(to) ? to : [to],
              subject,
              html,
            }),
          });

          const resendData = await resendResponse.json().catch(() => ({}));
          if (!resendResponse.ok) {
            console.warn('[EmailService Resend Fallback Warning]:', resendData);
            return { success: false, status: 'PROVIDER_ERROR', error: resendData };
          }

          return {
            success: true,
            status: 'ACCEPTED_BY_PROVIDER',
            messageId: resendData.id,
            fallbackUsed: true,
          };
        } catch (resendErr) {
          console.error('[EmailService Resend Fallback Network Error]:', resendErr.message);
          return { success: false, status: 'NETWORK_FAILURE', error: resendErr.message };
        }
      }

      return {
        success: false,
        status: 'PROVIDER_ERROR',
        error: smtpErr.message,
      };
    }
  }

  // 3. Secondary Provider: Resend (if SMTP credentials are not configured)
  if (resendApiKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
          to: Array.isArray(to) ? to : [to],
          subject,
          html,
        }),
      });

      const resData = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.warn('[EmailService Resend Warning]:', resData);
        return { success: false, status: 'PROVIDER_ERROR', error: resData };
      }

      return { success: true, status: 'ACCEPTED_BY_PROVIDER', messageId: resData.id };
    } catch (err) {
      console.error('[EmailService Network Error]:', err.message);
      return { success: false, status: 'NETWORK_FAILURE', error: err.message };
    }
  }

  // 4. Fallback simulation when no provider is configured
  console.log(`[EmailService] (Local/Simulation Mode): No email provider configured. Logged email for ${to}. Subject: "${subject}"`);
  return {
    success: true,
    status: 'SIMULATED_LOCAL',
    message: 'Email dispatched to log. Configure SMTP_USER & SMTP_PASS in server/.env for live transmission.',
  };
}

export class EmailService {
  /**
   * Send the account email verification link.
   * This method intentionally bypasses the verified-patient notification guard.
   */
  static async sendVerificationEmail({ patientEmail, patientName, verificationToken }) {
    const verificationUrl = `${process.env.CLIENT_ORIGIN || 'http://localhost:5174'}/patient/verify-email?token=${encodeURIComponent(verificationToken)}`;
    const safeName = String(patientName || 'Patient').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[c]);

    return dispatchEmail({
      to: patientEmail,
      subject: 'Verify your MediQueue AI email address',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #0284c7;">MediQueue AI</h2>
          <p>Dear <strong>${safeName}</strong>,</p>
          <p>Please verify your email address to activate your patient account.</p>
          <p><a href="${verificationUrl}" style="display:inline-block;padding:12px 20px;background:#0284c7;color:white;text-decoration:none;border-radius:6px;">Verify Email Address</a></p>
          <p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>
          <p>Less Waiting, Better Care.</p>
        </div>
      `,
      text: `Dear ${patientName || 'Patient'}, verify your MediQueue AI email address using this link: ${verificationUrl}. This link expires in 24 hours.`,
    });
  }

  /**
   * Send appointment confirmation email to the patient
   */
  static async sendBookingConfirmation({ patientEmail, patientName, appointmentNo, departmentName, doctorName, appointmentDate, slotTime, tokenCode, estimatedWaitMinutes }) {
    if (!(await ensureVerifiedPatientEmail(patientEmail))) {
      return { success: false, status: 'EMAIL_NOT_VERIFIED' };
    }
    const emailSubject = `Appointment Confirmed: Token ${tokenCode} — MediQueue AI`;
    const formattedDate = new Date(appointmentDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #0284c7; margin-bottom: 4px;">MediQueue AI</h2>
          <p style="color: #64748b; font-size: 14px; margin-top: 0;">Less Waiting, Better Care.</p>
        </div>
        <p>Dear <strong>${patientName}</strong>,</p>
        <p>Your specialist appointment has been scheduled and your live queue token has been generated.</p>
        
        <div style="background-color: #f0f9ff; border-left: 4px solid #0284c7; padding: 16px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 4px 0;"><strong>Queue Token:</strong> <span style="font-size: 18px; color: #0284c7; font-weight: bold;">${tokenCode}</span></p>
          <p style="margin: 4px 0;"><strong>Appointment Reference:</strong> ${appointmentNo}</p>
          <p style="margin: 4px 0;"><strong>Department:</strong> ${departmentName}</p>
          <p style="margin: 4px 0;"><strong>Consulting Doctor:</strong> ${doctorName}</p>
          <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${formattedDate} at ${slotTime}</p>
          <p style="margin: 4px 0;"><strong>Estimated Waiting Time:</strong> ~${estimatedWaitMinutes} minutes <em style="font-size: 12px; color: #64748b;">(Subject to live OPD flow)</em></p>
        </div>

        <p style="color: #475569; font-size: 14px;">
          You can track your live queue status and check in directly from your <a href="${process.env.CLIENT_ORIGIN || 'http://localhost:5174'}/patient/dashboard" style="color: #0284c7;">Patient Dashboard</a>.
        </p>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">
          Confidential Medical Appointment Notice — MediQueue AI Intelligent Healthcare Systems.
        </p>
      </div>
    `;

    return dispatchEmail({
      to: patientEmail,
      subject: emailSubject,
      html: emailHtml,
    });
  }

  /**
   * Send appointment reminder email
   */
  static async sendAppointmentReminder({ patientEmail, patientName, tokenCode, doctorName, appointmentDate, slotTime }) {
    if (!(await ensureVerifiedPatientEmail(patientEmail))) {
      return { success: false, status: 'EMAIL_NOT_VERIFIED' };
    }
    const subject = `Reminder: Doctor Appointment Tomorrow (Token ${tokenCode})`;
    const html = `<p>Dear ${patientName}, this is a reminder for your consultation tomorrow at ${slotTime} with ${doctorName}.</p>`;

    return dispatchEmail({
      to: patientEmail,
      subject,
      html,
    });
  }
  
  /**
   * Send a queue or appointment update email to a patient.
   * Used by admin Notify, Call, and cancellation actions.
   */
  static async sendPatientUpdateEmail({
    patientEmail,
    patientName,
    subject,
    title,
    message,
    tokenCode,
    doctorName,
    appointmentDate,
    slotTime,
  }) {
    if (!patientEmail) {
      return {
        success: false,
        status: 'MISSING_RECIPIENT',
      };
    }

    if (!(await ensureVerifiedPatientEmail(patientEmail))) {
      return { success: false, status: 'EMAIL_NOT_VERIFIED' };
    }

    const escapeHtml = (value) =>
      String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character]);

    const safeName = escapeHtml(patientName || 'Patient');
    const safeTitle = escapeHtml(title || 'Appointment Update');
    const safeMessage = escapeHtml(message || '');
    const safeToken = escapeHtml(tokenCode || 'Not assigned');
    const safeDoctor = escapeHtml(doctorName || 'Assigned Specialist');
    const safeSlotTime = escapeHtml(slotTime || 'Not specified');

    const formattedDate = appointmentDate
      ? new Date(appointmentDate).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : 'Not specified';

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #0284c7;">MediQueue AI</h2>
        <p>Dear <strong>${safeName}</strong>,</p>
        <h3>${safeTitle}</h3>
        <p>${safeMessage}</p>
        <div style="background: #f0f9ff; padding: 16px; border-radius: 6px;">
          <p><strong>Queue Token:</strong> ${safeToken}</p>
          <p><strong>Doctor:</strong> ${safeDoctor}</p>
          <p><strong>Appointment Date:</strong> ${formattedDate}</p>
          <p><strong>Appointment Time:</strong> ${safeSlotTime}</p>
        </div>
        <p style="color: #64748b; font-size: 12px;">
          This is an automated notification from MediQueue AI.
        </p>
      </div>
    `;

    return dispatchEmail({
      to: patientEmail,
      subject,
      html: emailHtml,
    });
  }
}

export default EmailService;
