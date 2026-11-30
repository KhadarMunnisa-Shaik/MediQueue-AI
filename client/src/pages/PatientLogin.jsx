import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Activity, AlertCircle, ArrowLeft, MailCheck } from 'lucide-react';

export default function PatientLogin() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationRequired, setVerificationRequired] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendMessage('');
    setVerificationRequired(false);
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'PATIENT') {
        if (user.isProfileComplete === false) {
          navigate('/patient/profile-completion');
        } else {
          navigate('/patient/dashboard');
        }
      } else {
        setError('Access denied. Please use the login page for your account type.');
      }
    } catch (err) {
      const code = err.response?.data?.code;
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
      if (code === 'EMAIL_NOT_VERIFIED') {
        setVerificationRequired(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError('');
    setResendMessage('');

    try {
      const response = await api.post('/auth/resend-verification', { email });
      setResendMessage(
        response.data?.message ||
        'If an unverified account exists for this email, a verification link has been sent.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process the request right now. Please try again later.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '36px' }}>
        <button
          type="button"
          className="btn-outline"
          onClick={() => navigate('/')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px', padding: '6px 12px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <Activity color="var(--primary)" size={28} />
            <span style={{ fontSize: '1.4rem', fontWeight: '700' }}>MediQueue AI</span>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>Patient Portal Sign In</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Access your appointments and live queue status</p>
        </div>

        {error && (
          <div style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            padding: '12px',
            borderRadius: 'var(--radius)',
            fontSize: '0.875rem',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {resendMessage && (
          <div style={{
            background: 'var(--success-bg, #ecfdf5)',
            color: 'var(--success, #047857)',
            padding: '12px',
            borderRadius: 'var(--radius)',
            fontSize: '0.875rem',
            marginBottom: '18px',
            lineHeight: 1.5,
          }}>
            <MailCheck size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
            {resendMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              placeholder="patient@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: '8px', padding: '12px' }}
          >
            {loading ? 'Signing in...' : 'Sign In as Patient'}
          </button>
        </form>

        {verificationRequired && (
          <div style={{ marginTop: '18px', textAlign: 'center' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '10px' }}>
              Your email address has not been verified yet.
            </p>
            <button
              type="button"
              className="btn-outline"
              disabled={resending || !email.trim()}
              onClick={handleResend}
              style={{ width: '100%', padding: '11px' }}
            >
              {resending ? 'Sending...' : 'Resend Verification Email'}
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <Link to="/patient/register" style={{ color: 'var(--primary)', fontWeight: '600' }}>
            Register now
          </Link>
        </div>

        <div style={{ textAlign: 'center', marginTop: '16px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
          <Link to="/" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}