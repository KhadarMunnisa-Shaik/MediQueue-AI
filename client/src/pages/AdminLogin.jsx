import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, AlertCircle, ArrowLeft } from 'lucide-react';

export default function AdminLogin() {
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
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        // If a patient attempts to log in as admin, block access
        setError('Access denied: You do not have administrative privileges.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', background: '#0f172a' }}>
      <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '36px', background: '#ffffff' }}>
        <button
          type="button"
          className="btn-outline"
          onClick={() => navigate('/')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px', padding: '6px 12px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={15} /> Back to Home
        </button>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            background: '#e0f2fe',
            width: '54px',
            height: '54px',
            borderRadius: '14px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px'
          }}>
            <Shield color="#0284c7" size={30} />
          </div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '700', color: '#0f172a' }}>Hospital Administration</h2>
          <p style={{ fontSize: '0.875rem', color: '#64748b' }}>Restricted to authorized clinic staff</p>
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
            <label>Admin Email</label>
            <input
              type="email"
              required
              placeholder="admin@mediqueue.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Master Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: '100%', marginTop: '8px', padding: '12px', background: '#0f172a' }}
          >
            {loading ? 'Authenticating...' : 'Sign In to Admin Portal'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
          <Link to="/" style={{ fontSize: '0.85rem', color: '#64748b' }}>
            ← Back to Public Gateway
          </Link>
        </div>
      </div>
    </div>
  );
}
