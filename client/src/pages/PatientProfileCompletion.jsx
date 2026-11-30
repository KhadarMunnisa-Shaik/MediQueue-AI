import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { UserCheck, AlertCircle, ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';

export default function PatientProfileCompletion() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    dateOfBirth: '',
    gender: 'Male',
    bloodGroup: 'O+',
    address: '',
    emergencyContact: '',
  });

  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Pre-populate with live profile data on mount
  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        const res = await api.get('/auth/me');
        if (res.data?.success && isMounted) {
          const u = res.data.data;
          const p = u.patient || {};
          let formattedDob = '';
          if (p.dateOfBirth) {
            try {
              formattedDob = new Date(p.dateOfBirth).toISOString().slice(0, 10);
            } catch (e) {
              formattedDob = '';
            }
          }

          setFormData({
            fullName: u.fullName || user?.fullName || '',
            phone: u.phone || user?.phone || '',
            dateOfBirth: formattedDob,
            gender: p.gender || 'Male',
            bloodGroup: p.bloodGroup || 'O+',
            address: p.address || '',
            emergencyContact: p.emergencyContact || '',
          });
        }
      } catch (err) {
        console.warn('Could not pre-fetch profile, using session defaults:', err.message);
      } finally {
        if (isMounted) setFetching(false);
      }
    };

    loadProfile();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.put('/auth/profile', formData);
      if (res.data?.success) {
        // Update local session
        const updatedUser = { ...user, ...res.data.data };
        localStorage.setItem('mq_user', JSON.stringify(updatedUser));
        navigate('/patient/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile. Please check all fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', background: 'var(--bg-main)' }}>
      <div className="card" style={{ maxWidth: '620px', width: '100%', padding: '36px' }}>
        <button
          type="button"
          className="btn-outline"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/patient/dashboard'))}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px', padding: '6px 12px', fontSize: '0.85rem' }}
        >
          <ArrowLeft size={15} /> Back
        </button>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            background: 'var(--primary-light)',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '12px'
          }}>
            <UserCheck color="var(--primary)" size={30} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '700', color: 'var(--text-main)' }}>Complete Your Patient Profile</h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Hospital regulations require these verified details before allocating live queue tokens
          </p>
        </div>

        {error && (
          <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '14px', borderRadius: 'var(--radius)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {fetching ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            <Loader2 size={28} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block' }} />
            Loading your registered information...
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label>Full Name *</label>
                <input required name="fullName" value={formData.fullName} onChange={handleChange} placeholder="First & Last Name" />
              </div>
              <div className="input-group">
                <label>Phone Number *</label>
                <input required name="phone" value={formData.phone} onChange={handleChange} placeholder="+91-9876543210" />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label>Date of Birth *</label>
                <input required type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleChange} />
              </div>
              <div className="input-group">
                <label>Gender *</label>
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

            <div className="input-group">
              <label>Residential Address *</label>
              <input required name="address" value={formData.address} onChange={handleChange} placeholder="Street, City, Postal Code" />
            </div>

            <div className="input-group">
              <label>Emergency Contact (Name / Phone) *</label>
              <input required name="emergencyContact" value={formData.emergencyContact} onChange={handleChange} placeholder="Relative / Guardian Phone" />
            </div>

            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', padding: '12px', marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              {loading ? 'Validating & Saving...' : 'Save & Proceed to Dashboard'} <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
