import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, AlertCircle, ArrowLeft } from 'lucide-react';

export default function DoctorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);

      if (user?.role === 'DOCTOR') {
        navigate('/doctor/dashboard');
      } else {
        setError('Access denied. This account does not have Doctor privileges.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Doctor authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      background: '#f1f5f9'
    }}>
      <div className="card" style={{
        width: '100%',
        maxWidth: '420px',
        padding: '36px',
        background: '#ffffff'
      }}>
        <button
          type="button"
          className="btn-outline"
          onClick={() => navigate('/')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            marginBottom: '20px',
            padding: '6px 12px',
            fontSize: '0.85rem'
          }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            background: '#dcfce7',
            width: '58px',
            height: '58px',
            borderRadius: '14px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px'
          }}>
            <Stethoscope color="#15803d" size={30} />
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: '700', color: '#0f172a' }}>
            Doctor Portal
          </h2>

          <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
            Sign in to manage your consultation queue
          </p>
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

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Doctor Email</label>
            <input
              type="email"
              required
              placeholder="doctor@mediqueue.ai"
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
            style={{
              width: '100%',
              marginTop: '8px',
              padding: '12px',
              background: '#15803d'
            }}
          >
            {loading ? 'Authenticating...' : 'Sign In to Doctor Portal'}
          </button>
        </form>

        <div style={{
          textAlign: 'center',
          marginTop: '20px',
          borderTop: '1px solid var(--border)',
          paddingTop: '16px'
        }}>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Authorized doctor accounts only
          </span>
        </div>
      </div>
    </div>
  );
}