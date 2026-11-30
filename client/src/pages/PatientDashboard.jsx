import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Calendar,
  Clock,
  User,
  AlertCircle,
  CheckCircle,
  PlusCircle,
  Bell,
  LogOut,
  ChevronRight,
  FileText
} from 'lucide-react';

export default function PatientDashboard() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState({
    upcomingAppointments: [],
    appointmentHistory: [],
    notifications: [],
    activeEmergencies: [],
  });
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/patient/dashboard');
      if (res.data.success) {
        setDashboardData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load patient dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Real-time listener for queue, emergencies, and notifications
  useEffect(() => {
    if (!socket) return;

    socket.on('QUEUE_UPDATE', () => {
      fetchDashboard();
    });

    socket.on('EMERGENCY_ALERT', (alert) => {
      setActionMessage(`Medical Emergency Alert: ${alert.title} (+${alert.delayImpact || 30}m delay)`);
      fetchDashboard();
    });

    socket.on('NEW_NOTIFICATION', (notif) => {
      setActionMessage(`Notice: ${notif.title} - ${notif.message}`);
      fetchDashboard();
    });

    return () => {
      socket.off('QUEUE_UPDATE');
      socket.off('EMERGENCY_ALERT');
      socket.off('NEW_NOTIFICATION');
    };
  }, [socket]);

  const handleCheckIn = async (appointmentId) => {
    try {
      setActionMessage('');
      setErrorMessage('');
      const res = await api.post(`/patient/appointments/${appointmentId}/check-in`);
      if (res.data.success) {
        setActionMessage('Checked in successfully! You are active in the live queue.');
        fetchDashboard();
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Check-in failed.');
    }
  };

  const handleCancel = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;

    try {
      setActionMessage('');
      setErrorMessage('');
      const res = await api.post(`/patient/appointments/${appointmentId}/cancel`, {
        reason: 'Cancelled by patient from portal',
      });
      if (res.data.success) {
        setActionMessage('Appointment cancelled.');
        fetchDashboard();
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Cancellation failed.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)' }}>
      {/* Top Navigation */}
      <header style={{
        background: '#fff',
        borderBottom: '1px solid var(--border)',
        padding: '16px 36px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--secondary)' }}>
            MediQueue <span style={{ color: 'var(--primary)' }}>Patient Care</span>
          </h2>
          <span style={{ fontSize: '0.8rem', background: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', color: '#475569' }}>
            UHID: {user?.uhid || 'MQ-PT-LIVE'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Welcome, <strong>{user?.fullName}</strong>
          </span>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => navigate('/patient/profile-completion')}>
            <User size={16} /> Edit Profile
          </button>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={logout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div style={{ maxWidth: '1100px', margin: '30px auto', padding: '0 20px' }}>
        {/* Banner Alert Messages */}
        {actionMessage && (
          <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: '14px', borderRadius: 'var(--radius)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle size={18} /> {actionMessage}
          </div>
        )}
        {/* Active Emergency Disruptions Banner */}
        {dashboardData.activeEmergencies && dashboardData.activeEmergencies.length > 0 && (
          <div style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger)',
            color: '#991b1b',
            padding: '16px 20px',
            borderRadius: 'var(--radius)',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            {dashboardData.activeEmergencies.map((em) => (
              <div key={em.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--danger)' }} />
                <div>
                  <strong style={{ fontSize: '0.95rem' }}>Medical Emergency Priority Notice: {em.title}</strong>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.875rem', lineHeight: '1.4' }}>
                    A medical emergency is affecting {em.department ? `the ${em.department.name} department` : "the hospital's outpatient queues"}.
                    Your appointment may be delayed by approximately <strong>+{em.delayImpactMinutes || 30} minutes</strong>. Please remain available.
                    We will update your waiting time when the queue resumes.
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {errorMessage && (
          <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '14px', borderRadius: 'var(--radius)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} /> {errorMessage}
          </div>
        )}

        {/* Action Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>My Appointments & Live Queue</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Real-time waiting status and consultation details</p>
          </div>
          <button
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            onClick={() => navigate('/patient/book')}
          >
            <PlusCircle size={18} /> Book New Appointment
          </button>
        </div>

        {/* Upcoming Appointments Section */}
        <div style={{ marginBottom: '36px' }}>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={18} color="var(--primary)" /> Active & Upcoming Consultations
          </h3>

          {loading ? (
            <p>Loading appointments...</p>
          ) : dashboardData.upcomingAppointments.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>You have no active appointments booked.</p>
              <button className="btn-primary" onClick={() => navigate('/patient/book')}>
                Schedule Your First Appointment
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '16px' }}>
              {dashboardData.upcomingAppointments.map((appt) => (
                <div key={appt.id} className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{appt.appointmentNo}</span>
                    <h4 style={{ fontSize: '1.1rem', marginTop: '2px' }}>{appt.doctor?.fullName}</h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '500' }}>
                      {appt.department?.name}
                    </span>
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-main)' }}>
                      <Calendar size={16} /> {new Date(appt.appointmentDate).toLocaleDateString()}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      <Clock size={16} /> Slot: {appt.slotTime}
                    </div>
                  </div>

                  {/* Live Queue Token & Estimated Wait Card */}
                  <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)' }}>QUEUE TOKEN</span>
                      <span className={`badge badge-${appt.queueEntry?.status || appt.status}`}>
                        {appt.queueEntry?.status || appt.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--primary)', margin: '4px 0' }}>
                      {appt.queueEntry?.tokenCode || 'Pending'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Position: <strong>#{appt.queueEntry?.position || 1}</strong> ({appt.queueEntry?.patientsAhead || 0} ahead)
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: '500', marginTop: '2px' }}>
                      Est. Wait: ~{appt.queueEntry?.estimatedWaitMinutes || 0} mins
                    </div>
                  </div>

                  {/* Actions: Check-in and Cancel appointment */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {appt.status === 'BOOKED' && (
                      <button
                        className="btn-primary"
                        style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                        onClick={() => handleCheckIn(appt.id)}
                      >
                        Self Check-In
                      </button>
                    )}



                    {appt.status !== 'COMPLETED' && (
                      <button
                        className="btn-danger"
                        style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                        onClick={() => handleCancel(appt.id)}
                      >
                        Cancel Appointment
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Consultation History / Medical Records */}
        <div style={{ marginBottom: '36px' }}>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="var(--primary)" /> Consultation History / Medical Records
          </h3>

          {(() => {
            const records = (dashboardData.appointmentHistory || [])
              .filter((appt) => appt.consultation)
              .sort((a, b) => new Date(b.consultation.startedAt) - new Date(a.consultation.startedAt));

            return records.length > 0 ? (
              <div style={{ display: 'grid', gap: '14px' }}>
                {records.map((appt) => {
                  const consultation = appt.consultation;

                  return (
                    <div className="card" key={consultation.id} style={{ padding: '18px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                        <strong>Dr. {appt.doctor?.fullName || 'Doctor'}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          {consultation.startedAt
                            ? new Date(consultation.startedAt).toLocaleDateString()
                            : new Date(appt.appointmentDate).toLocaleDateString()}
                        </span>
                      </div>

                      <div style={{ fontSize: '0.88rem', lineHeight: 1.8 }}>
                        <div><strong>Department:</strong> {appt.department?.name || '-'}</div>
                        <div><strong>Diagnosis:</strong> {consultation.diagnosis || 'Not provided'}</div>
                        <div><strong>Prescription:</strong> {consultation.prescription || 'Not provided'}</div>
                        <div><strong>Consultation Notes:</strong> {consultation.notes || 'No additional notes'}</div>
                        <div><strong>Started:</strong> {consultation.startedAt ? new Date(consultation.startedAt).toLocaleString() : '-'}</div>
                        <div><strong>Ended:</strong> {consultation.endedAt ? new Date(consultation.endedAt).toLocaleString() : 'In progress'}</div>
                        <div><strong>Duration:</strong> {consultation.durationMinutes != null ? `${consultation.durationMinutes} minutes` : 'Not completed'}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="card" style={{ padding: '18px', color: 'var(--text-muted)' }}>
                No consultation records are available yet. Completed consultations will appear here.
              </div>
            );
          })()}
        </div>
        {/* Today's Operational Queue Notifications */}
        <div style={{ marginBottom: '36px' }}>
          <h3 style={{ fontSize: '1.15rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bell size={18} color="var(--primary)" /> Today's Live Queue Updates & Notices
          </h3>
          <div className="card" style={{ padding: '16px' }}>
            {dashboardData.notifications && dashboardData.notifications.length > 0 ? (
              dashboardData.notifications.map((n) => (
                <div key={n.id} style={{ borderBottom: '1px solid var(--border)', padding: '10px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.9rem' }}>{n.title}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Today at {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>{n.message}</p>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '8px 0' }}>
                No new operational notices or schedule disruptions for today.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
