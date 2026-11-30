import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Activity, Calendar, Clock, User, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';

export default function BookAppointment() {
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(new Date().toISOString().slice(0, 10));
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(null);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await api.get('/patient/departments');
        if (res.data.success) {
          setDepartments(res.data.data);
          if (res.data.data.length > 0) {
            setSelectedDeptId(res.data.data[0].id);
          }
        }
      } catch (err) {
        setError('Failed to load hospital departments.');
      }
    };
    fetchDepartments();
  }, []);

  const selectedDepartment = departments.find((d) => d.id === selectedDeptId);
  const eligibleDoctors = selectedDepartment?.doctors || [];

  useEffect(() => {
    if (eligibleDoctors.length > 0) {
      // Pick first available doctor if possible, or first doctor
      const firstAvailable = eligibleDoctors.find((d) => d.status === 'AVAILABLE');
      setSelectedDoctorId(firstAvailable ? firstAvailable.id : eligibleDoctors[0].id);
    } else {
      setSelectedDoctorId('');
    }
  }, [selectedDeptId, departments]);

  useEffect(() => {
    if (!selectedDoctorId) {
      setAvailableSlots([]);
      return;
    }

    const fetchSlots = async () => {
      try {
        const res = await api.get(`/patient/doctors/${selectedDoctorId}/availability?date=${appointmentDate}`);
        if (res.data.success) {
          setAvailableSlots(res.data.data.slots);
          const firstAvailable = res.data.data.slots.find((s) => s.isAvailable);
          if (firstAvailable) {
            setSelectedSlot(firstAvailable.time);
          }
        }
      } catch (err) {
        console.error('Error fetching availability:', err);
      }
    };
    fetchSlots();
  }, [selectedDoctorId, appointmentDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/patient/appointments', {
        departmentId: selectedDeptId,
        doctorId: selectedDoctorId,
        appointmentDate,
        slotTime: selectedSlot,
        reason,
      });

      if (res.data.success) {
        setBookingConfirmed(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Slot may have been taken.');
    } finally {
      setLoading(false);
    }
  };

  if (bookingConfirmed) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div className="card" style={{ maxWidth: '500px', width: '100%', textAlign: 'center', padding: '36px' }}>
          <div style={{ background: 'var(--success-bg)', width: '60px', height: '60px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
            <CheckCircle color="var(--success)" size={36} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '8px' }}>Booking Confirmed!</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
            Your appointment has been registered in the hospital database.
          </p>

          <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)', textAlign: 'left', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Appointment ID:</span>
              <strong>{bookingConfirmed.appointment.appointmentNo}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Queue Token:</span>
              <strong style={{ color: 'var(--primary)', fontSize: '1.2rem' }}>{bookingConfirmed.queueEntry.tokenCode}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Date & Slot:</span>
              <span>{appointmentDate} at {selectedSlot}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Queue Position:</span>
              <span>#{bookingConfirmed.queueEntry.position}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Email Confirmation:</span>
              <span style={{ fontWeight: 600, color: bookingConfirmed.emailDeliveryStatus === 'DELIVERED' ? 'var(--success)' : '#64748b' }}>
                {bookingConfirmed.emailDeliveryStatus === 'DELIVERED'
                  ? 'Delivered to inbox'
                  : bookingConfirmed.emailDeliveryStatus === 'SIMULATED_LOCAL'
                  ? 'Logged (Simulation Mode)'
                  : (bookingConfirmed.emailDeliveryStatus || 'Pending')}
              </span>
            </div>
          </div>

          {bookingConfirmed.emailDeliveryStatus === 'SIMULATED_LOCAL' && (
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '16px' }}>
              Note: Email dispatch was simulated locally. Add <code>RESEND_API_KEY</code> in server/.env to transmit live emails to your inbox.
            </p>
          )}

          <button className="btn-primary" style={{ width: '100%' }} onClick={() => navigate('/patient/dashboard')}>
            Go to My Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '720px', margin: '40px auto', padding: '0 20px' }}>
      <button
        className="btn-outline"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '20px' }}
        onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/patient/dashboard'))}
      >
        <ArrowLeft size={16} /> Back
      </button>

      <div className="card" style={{ padding: '32px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '6px' }}>Schedule Consultation</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px' }}>
          Select your specialty, doctor, and convenient time slot
        </p>

        {error && (
          <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px', borderRadius: 'var(--radius)', marginBottom: '18px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Department / Specialty</label>
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              required
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name} ({dept.code}) - Avg {dept.avgConsultMinutes}m
                </option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>Select Specialist Doctor</label>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              required
              disabled={eligibleDoctors.length === 0}
            >
              {eligibleDoctors.map((doc) => {
                const isAvail = doc.status === 'AVAILABLE';
                return (
                  <option key={doc.id} value={doc.id} disabled={!isAvail}>
                    {doc.fullName} — {doc.specialization} ({doc.roomNumber}) {!isAvail ? `[${doc.status.replace('_', ' ')}]` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Alternative doctor notification banner */}
          {(() => {
            const currentDoc = eligibleDoctors.find((d) => d.id === selectedDoctorId);
            if (currentDoc && currentDoc.status !== 'AVAILABLE') {
              const alternativeDoc = eligibleDoctors.find((d) => d.id !== currentDoc.id && d.status === 'AVAILABLE');
              return (
                <div style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning)', padding: '12px 14px', borderRadius: 'var(--radius)', marginBottom: '16px', fontSize: '0.875rem' }}>
                  <p style={{ margin: 0, fontWeight: 600, color: '#92400e' }}>
                    {currentDoc.fullName} is currently {currentDoc.status.replace('_', ' ')}.
                  </p>
                  {alternativeDoc ? (
                    <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: '#78350f' }}>
                        Alternative available in this department: <strong>{alternativeDoc.fullName}</strong>
                      </span>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                        onClick={() => setSelectedDoctorId(alternativeDoc.id)}
                      >
                        Switch to {alternativeDoc.fullName.split(' ')[1] || 'Doctor'}
                      </button>
                    </div>
                  ) : (
                    <p style={{ margin: '4px 0 0 0', color: '#78350f' }}>
                      No alternative doctors are currently on duty in this department. Please check back later or choose another specialty.
                    </p>
                  )}
                </div>
              );
            }
            return null;
          })()}

          <div className="input-group">
            <label>Appointment Date</label>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>Available Consultation Slots</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '10px', marginTop: '6px' }}>
              {availableSlots.map((slot) => (
                <button
                  type="button"
                  key={slot.time}
                  disabled={!slot.isAvailable}
                  onClick={() => setSelectedSlot(slot.time)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: selectedSlot === slot.time ? 'var(--primary)' : 'var(--border)',
                    background: selectedSlot === slot.time ? 'var(--primary)' : slot.isAvailable ? '#fff' : '#f1f5f9',
                    color: selectedSlot === slot.time ? '#fff' : slot.isAvailable ? 'var(--text-main)' : '#94a3b8',
                    cursor: slot.isAvailable ? 'pointer' : 'not-allowed',
                    fontWeight: '500',
                    fontSize: '0.85rem'
                  }}
                >
                  {slot.time}
                </button>
              ))}
            </div>
          </div>

          <div className="input-group" style={{ marginTop: '16px' }}>
            <label>Reason for Visit / Primary Symptoms</label>
            <textarea
              rows="3"
              placeholder="e.g. Chest discomfort, chronic cough, acute joint pain, fever..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '10px 12px', marginTop: '6px', fontSize: '0.8rem', color: '#991b1b', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span><strong>Medical Safety Notice:</strong> If you or the patient are experiencing acute chest pain, severe shortness of breath, sudden numbness, or heavy bleeding, call local emergency services immediately rather than scheduling an outpatient consultation.</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading || !selectedSlot}
            style={{ width: '100%', padding: '12px', marginTop: '16px' }}
          >
            {loading ? 'Confirming with Database...' : `Book Appointment for ${selectedSlot}`}
          </button>
        </form>
      </div>
    </div>
  );
}
