import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Activity, AlertCircle, ArrowLeft, Mail, CheckCircle2 } from 'lucide-react';

export default function PatientRegister() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    gender: 'Male',
    bloodGroup: 'O+',
    emergencyContact: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationResult, setRegistrationResult] = useState(null);

  const { registerPatient } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await registerPatient(formData);
      if (!result?.success) {
        throw new Error(result?.message || 'Registration failed. Please try again.');
      }
      setRegistrationResult(result);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="card" style={{ width: '100%', maxWidth: '540px', padding: '36px' }}>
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
          <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>
            {registrationResult ? 'Check Your Email' : 'Patient Registration'}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            {registrationResult
              ? 'One more step to activate your patient account'
              : 'Create your profile to access smart hospital queues'}
          </p>
        </div>

        {registrationResult ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{
              background: 'var(--primary-bg, #eff6ff)',
              borderRadius: '50%',
              width: '72px',
              height: '72px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}>
              {registrationResult.data?.emailSent
                ? <Mail size={34} color="var(--primary)" />
                : <CheckCircle2 size={34} color="var(--primary)" />}
            </div>

            <p style={{ marginBottom: '10px', lineHeight: 1.6 }}>
              {registrationResult.message}
            </p>
            <p style={{ fontWeight: '600', marginBottom: '8px', overflowWrap: 'anywhere' }}>
              {registrationResult.data?.email || formData.email}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '22px' }}>
              Open the verification email and click the link. The link expires after 24 hours.
              Check your spam folder if you cannot find it.
            </p>

            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/patient/login', {
                state: { email: registrationResult.data?.email || formData.email }
              })}
              style={{ width: '100%', padding: '12px' }}
            >
              Continue to Sign In
            </button>
          </div>
        ) : (
          <>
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
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  required
                  placeholder="e.g. John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="john@example.com"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>

                <div className="input-group">
                  <label>Password *</label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    placeholder="Min 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Contact Phone</label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="+91-9876543210"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>

                <div className="input-group">
                  <label>Emergency Contact</label>
                  <input
                    type="tel"
                    name="emergencyContact"
                    placeholder="Relative / Guardian"
                    value={formData.emergencyContact}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Gender</label>
                  <select name="gender" value={formData.gender} onChange={handleChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>Blood Group</label>
                  <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange}>
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
                style={{ width: '100%', marginTop: '12px', padding: '12px' }}
              >
                {loading ? 'Registering...' : 'Create Patient Account'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Already have an account?{' '}
              <Link to="/patient/login" style={{ color: 'var(--primary)', fontWeight: '600' }}>
                Sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}