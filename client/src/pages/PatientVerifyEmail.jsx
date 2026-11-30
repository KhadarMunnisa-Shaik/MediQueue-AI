import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Activity, AlertCircle, CheckCircle2, MailCheck } from 'lucide-react';
import api from '../services/api';

export default function PatientVerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'ready' : 'invalid');
  const [message, setMessage] = useState(
    token ? '' : 'The verification link is missing its token.'
  );

  const handleVerify = async () => {
    if (!token) return;

    setStatus('loading');
    setMessage('');

    try {
      const response = await api.post('/auth/verify-email', { token });
      setStatus('success');
      setMessage(response.data?.message || 'Your email has been verified successfully. You can now sign in.');
    } catch (err) {
      setStatus('error');
      setMessage(
        err.response?.data?.message ||
        'This verification link is invalid or expired. Please request a new one.'
      );
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="card" style={{ width: '100%', maxWidth: '460px', padding: '36px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <Activity color="var(--primary)" size={28} />
          <span style={{ fontSize: '1.4rem', fontWeight: '700' }}>MediQueue AI</span>
        </div>

        <div style={{
          width: '72px',
          height: '72px',
          borderRadius: '50%',
          margin: '0 auto 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: status === 'success' ? 'var(--success-bg, #ecfdf5)' : 'var(--primary-bg, #eff6ff)',
        }}>
          {status === 'success'
            ? <CheckCircle2 size={36} color="var(--success, #047857)" />
            : status === 'error' || status === 'invalid'
              ? <AlertCircle size={36} color="var(--danger)" />
              : <MailCheck size={36} color="var(--primary)" />}
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '12px' }}>
          {status === 'success'
            ? 'Email Verified'
            : status === 'loading'
              ? 'Verifying Your Email'
              : 'Verify Your Email Address'}
        </h2>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '22px' }}>
          {message || 'Confirm your email address to activate your MediQueue AI patient account.'}
        </p>

        {status === 'ready' && (
          <button
            type="button"
            className="btn-primary"
            onClick={handleVerify}
            style={{ width: '100%', padding: '12px' }}
          >
            Verify Email Address
          </button>
        )}

        {status === 'loading' && (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Please wait while we verify your email...
          </p>
        )}

        {(status === 'success' || status === 'error' || status === 'invalid') && (
          <Link
            to="/patient/login"
            className="btn-primary"
            style={{ display: 'block', width: '100%', padding: '12px', textDecoration: 'none', boxSizing: 'border-box' }}
          >
            Continue to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}