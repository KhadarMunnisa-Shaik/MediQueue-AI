import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, AlertCircle, CalendarDays, CheckCircle2, Clock,
  ClipboardList, FileText, LogOut, RefreshCw, Stethoscope,
  UserRound, Users, Play, Check, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f7fb',
    color: '#172033',
    fontFamily: 'Inter, system-ui, sans-serif',
  },
  header: {
    background: '#ffffff',
    borderBottom: '1px solid #e5eaf1',
    padding: '17px 28px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  main: {
    maxWidth: 1440,
    margin: '0 auto',
    padding: '28px',
  },
  card: {
    background: '#ffffff',
    border: '1px solid #e7ebf2',
    borderRadius: 14,
    padding: 20,
    boxShadow: '0 2px 8px rgba(15,23,42,0.025)',
  },
  muted: { color: '#718096' },
  primaryButton: {
    background: '#176b55',
    color: '#ffffff',
    border: 0,
    borderRadius: 8,
    padding: '11px 16px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButton: {
    background: '#ffffff',
    color: '#334155',
    border: '1px solid #dce3ec',
    borderRadius: 8,
    padding: '10px 14px',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: '11px 12px',
    border: '1px solid #dce3ec',
    borderRadius: 8,
    fontSize: 14,
    outlineColor: '#176b55',
    background: '#ffffff',
  },
};

const statusColors = {
  WAITING: { background: '#fff7e6', color: '#a16207' },
  CALLED: { background: '#eaf2ff', color: '#2457a6' },
  CONSULTING: { background: '#e8f7ef', color: '#167044' },
  COMPLETED: { background: '#edf2f7', color: '#526174' },
  SKIPPED: { background: '#fff0ed', color: '#b54735' },
  CANCELLED: { background: '#f1f1f1', color: '#666666' },
};

function formatTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(seconds) {
  const safe = Math.max(0, seconds || 0);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  return [hours, minutes, secs]
    .map(value => String(value).padStart(2, '0'))
    .join(':');
}

function getPatientName(entry) {
  return entry?.appointment?.patient?.user?.fullName ||
    entry?.appointment?.patient?.fullName ||
    'Patient';
}

function getPatientPhone(entry) {
  return entry?.appointment?.patient?.user?.phone || 'Not provided';
}

function StatusBadge({ status }) {
  const colors = statusColors[status] || statusColors.WAITING;

  return (
    <span style={{
      ...colors,
      display: 'inline-block',
      padding: '5px 10px',
      borderRadius: 20,
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: '.3px',
      whiteSpace: 'nowrap',
    }}>
      {(status || 'UNKNOWN').replace('_', ' ')}
    </span>
  );
}

export default function DoctorDashboard() {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [notes, setNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState('');

  const [currentTime, setCurrentTime] = useState(Date.now());

  const fetchDashboard = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setRefreshing(true);

      const response = await api.get('/doctor/dashboard');

      if (response.data.success) {
        setDashboard(response.data.data);
        setError('');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your dashboard. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Join only this authenticated doctor's queue.
  useEffect(() => {
    if (!socket || !user?.doctorId) return;

    const refreshQueue = () => fetchDashboard();

    socket.emit('join_doctor_queue', {
      doctorId: user.doctorId,
    });

    socket.on('QUEUE_UPDATE', refreshQueue);

    return () => {
      socket.off('QUEUE_UPDATE', refreshQueue);
      socket.emit('leave_doctor_queue', {
        doctorId: user.doctorId,
      });
    };
  }, [socket, user?.doctorId, fetchDashboard]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const queue = dashboard?.queue || [];
  const counts = dashboard?.counts || {};

  const selectedEntry = useMemo(
    () => queue.find(entry => entry.id === selectedId) || null,
    [queue, selectedId]
  );

  const activeEntry = queue.find(entry => entry.status === 'CONSULTING');
  const activeConsultation = activeEntry?.appointment?.consultation;

  const consultationStartedAt = activeConsultation?.startedAt;
  const elapsedSeconds = consultationStartedAt
    ? Math.floor(
        (currentTime - new Date(consultationStartedAt).getTime()) / 1000
      )
    : 0;

  const handleLogout = () => {
    logout();
    navigate('/doctor/login');
  };

  const handleStart = async (entry) => {
    if (!window.confirm(
      `Start consultation for ${getPatientName(entry)} (${entry.tokenCode})?`
    )) return;

    setActionLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await api.post(
        `/doctor/queue/${entry.id}/start`
      );

      setMessage(response.data.message || 'Consultation started.');
      setSelectedId(entry.id);
      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to start consultation.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!activeEntry) return;

    if (!window.confirm(
      'Complete this consultation? The patient will receive a completion email.'
    )) return;

    setActionLoading(true);
    setError('');
    setMessage('');

    try {
      const appointmentId = activeEntry.appointmentId;

      const response = await api.post(
        `/doctor/appointments/${appointmentId}/complete`,
        { notes, diagnosis, prescription }
      );

      setMessage(
        response.data.message || 'Consultation completed successfully.'
      );

      setNotes('');
      setDiagnosis('');
      setPrescription('');

      await fetchDashboard();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to complete consultation.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: '#f4f7fb',
        color: '#526174',
      }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={30} />
          <p>Loading Doctor Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 43,
            height: 43,
            background: '#e7f4ef',
            color: '#176b55',
            borderRadius: 12,
            display: 'grid',
            placeItems: 'center',
          }}>
            <Stethoscope size={24} />
          </div>
          <div>
            <div style={{ fontSize: 19, fontWeight: 750 }}>
              MediQueue AI
            </div>
            <div style={{ fontSize: 12, color: '#718096' }}>
              Doctor Portal
            </div>
          </div>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
        }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 14, fontWeight: 650 }}>
              {dashboard?.doctor?.fullName || user?.fullName || 'Doctor'}
            </div>
            <div style={{ fontSize: 12, color: '#718096' }}>
              {dashboard?.doctor?.specialization || 'Medical Professional'}
            </div>
          </div>
          <button
            style={styles.secondaryButton}
            onClick={handleLogout}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 22,
        }}>
          <div>
            <h1 style={{ fontSize: 25, margin: '0 0 6px' }}>
              Doctor Dashboard
            </h1>
            <p style={{ margin: 0, color: '#718096', fontSize: 14 }}>
              Monitor your patients and manage consultations.
            </p>
          </div>

          <button
            style={styles.secondaryButton}
            disabled={refreshing}
            onClick={() => fetchDashboard(true)}
          >
            <RefreshCw size={16} />
            {refreshing ? 'Refreshing...' : 'Refresh Queue'}
          </button>
        </div>

        {error && (
          <div style={{
            padding: 13,
            borderRadius: 9,
            background: '#fff0ed',
            color: '#b54735',
            marginBottom: 16,
            display: 'flex',
            gap: 9,
            alignItems: 'center',
            fontSize: 14,
          }}>
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {message && (
          <div style={{
            padding: 13,
            borderRadius: 9,
            background: '#e8f7ef',
            color: '#167044',
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 14,
          }}>
            <span><CheckCircle2 size={17} style={{ verticalAlign: 'middle' }} /> {message}</span>
            <button
              onClick={() => setMessage('')}
              style={{ border: 0, background: 'transparent', cursor: 'pointer', color: 'inherit' }}
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}>
          {[
            { label: 'Total Patients', value: counts.total ?? 0, icon: Users, color: '#315f9b' },
            { label: 'Waiting', value: counts.waiting ?? 0, icon: Clock, color: '#b7791f' },
            { label: 'Called', value: counts.called ?? 0, icon: Activity, color: '#315f9b' },
            { label: 'Consulting', value: counts.consulting ?? 0, icon: Stethoscope, color: '#167044' },
            { label: 'Completed', value: counts.completed ?? 0, icon: CheckCircle2, color: '#526174' },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div key={item.label} style={styles.card}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <span style={{ fontSize: 12, color: '#718096', fontWeight: 600 }}>
                    {item.label}
                  </span>
                  <Icon size={19} color={item.color} />
                </div>
                <div style={{
                  fontSize: 29,
                  fontWeight: 750,
                  marginTop: 12,
                  color: '#172033',
                }}>
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 0.9fr)',
          gap: 18,
          alignItems: 'start',
        }} className="doctor-dashboard-columns">

          <section style={styles.card}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 18,
            }}>
              <div>
                <h2 style={{ fontSize: 18, margin: 0 }}>
                  Today's Patient Queue
                </h2>
                <p style={{ ...styles.muted, fontSize: 12, margin: '5px 0 0' }}>
                  {queue.length} queue entries
                </p>
              </div>
              <CalendarDays size={21} color="#718096" />
            </div>

            {queue.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '45px 12px',
                color: '#718096',
              }}>
                <ClipboardList size={38} />
                <h3 style={{ color: '#334155', fontSize: 16 }}>
                  No patients in today's queue
                </h3>
                <p style={{ fontSize: 13 }}>
                  Patients assigned to your queue will appear here.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: 560,
                  fontSize: 13,
                }}>
                  <thead>
                    <tr style={{
                      background: '#f7f9fc',
                      color: '#718096',
                      textAlign: 'left',
                    }}>
                      {['Token', 'Patient', 'Appointment', 'Position', 'Status'].map(label => (
                        <th key={label} style={{
                          padding: '12px 10px',
                          fontWeight: 650,
                          whiteSpace: 'nowrap',
                        }}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {queue.map(entry => (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedId(entry.id)}
                        style={{
                          borderTop: '1px solid #edf0f5',
                          background: selectedId === entry.id ? '#f0f7f4' : '#ffffff',
                          cursor: 'pointer',
                        }}
                      >
                        <td style={{ padding: '14px 10px', fontWeight: 750, color: '#176b55' }}>
                          {entry.tokenCode || `#${entry.tokenNumber}`}
                        </td>
                        <td style={{ padding: '14px 10px', fontWeight: 600 }}>
                          {getPatientName(entry)}
                        </td>
                        <td style={{ padding: '14px 10px', whiteSpace: 'nowrap' }}>
                          {entry.appointment?.slotTime || '—'}
                        </td>
                        <td style={{ padding: '14px 10px' }}>
                          {entry.position ?? '—'}
                        </td>
                        <td style={{ padding: '14px 10px' }}>
                          <StatusBadge status={entry.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div style={{ display: 'grid', gap: 18 }}>
            <section style={styles.card}>
              <h2 style={{ fontSize: 18, margin: '0 0 17px' }}>
                <UserRound size={19} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                Patient Details
              </h2>

              {selectedEntry ? (
                <>
                  <div style={{
                    background: '#f7f9fc',
                    borderRadius: 10,
                    padding: 14,
                    marginBottom: 14,
                  }}>
                    <div style={{ fontSize: 17, fontWeight: 750 }}>
                      {getPatientName(selectedEntry)}
                    </div>
                    <div style={{ fontSize: 12, color: '#718096', marginTop: 5 }}>
                      Token: {selectedEntry.tokenCode || selectedEntry.tokenNumber}
                    </div>
                  </div>

                  {[
                    ['Appointment No.', selectedEntry.appointment?.appointmentNo],
                    ['Phone', getPatientPhone(selectedEntry)],
                    ['Department', selectedEntry.appointment?.department?.name],
                    ['Appointment Time', selectedEntry.appointment?.slotTime],
                    ['Queue Position', selectedEntry.position],
                    ['Estimated Wait', `${selectedEntry.estimatedWaitMinutes ?? 0} minutes`],
                    ['Reason', selectedEntry.appointment?.reason || 'Not specified'],
                  ].map(([label, value]) => (
                    <div key={label} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '9px 0',
                      borderBottom: '1px solid #edf0f5',
                      fontSize: 12,
                    }}>
                      <span style={{ color: '#718096' }}>{label}</span>
                      <strong style={{ textAlign: 'right', maxWidth: '60%', overflowWrap: 'anywhere' }}>
                        {value ?? '—'}
                      </strong>
                    </div>
                  ))}

                  <div style={{ marginTop: 15 }}>
                    <StatusBadge status={selectedEntry.status} />
                  </div>

                  {selectedEntry.status === 'CALLED' && (
                    <button
                      style={{ ...styles.primaryButton, width: '100%', marginTop: 16 }}
                      disabled={actionLoading || Boolean(activeEntry)}
                      onClick={() => handleStart(selectedEntry)}
                    >
                      <Play size={16} />
                      {activeEntry ? 'Another Consultation Is Active' : 'Start Consultation'}
                    </button>
                  )}

                  {selectedEntry.status === 'WAITING' && (
                    <p style={{
                      background: '#fff7e6',
                      color: '#946200',
                      padding: 11,
                      borderRadius: 8,
                      fontSize: 12,
                      lineHeight: 1.5,
                      marginTop: 14,
                    }}>
                      Waiting for Admin to call this patient. Consultation can start after the token is called.
                    </p>
                  )}

                  {selectedEntry.status === 'COMPLETED' && (
                    <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                      <p style={{ color: '#167044', fontSize: 13, marginBottom: 10 }}>
                        <CheckCircle2 size={16} style={{ verticalAlign: 'middle' }} /> Consultation completed.
                      </p>
                      <strong>Consultation Record</strong>
                      <div style={{ fontSize: 13, lineHeight: 1.8, marginTop: 8 }}>
                        <div><strong>Diagnosis:</strong> {selectedEntry.appointment?.consultation?.diagnosis || 'Not provided'}</div>
                        <div><strong>Prescription:</strong> {selectedEntry.appointment?.consultation?.prescription || 'Not provided'}</div>
                        <div><strong>Notes:</strong> {selectedEntry.appointment?.consultation?.notes || 'No additional notes'}</div>
                        <div><strong>Started:</strong> {selectedEntry.appointment?.consultation?.startedAt ? new Date(selectedEntry.appointment.consultation.startedAt).toLocaleString() : '-'}</div>
                        <div><strong>Ended:</strong> {selectedEntry.appointment?.consultation?.endedAt ? new Date(selectedEntry.appointment.consultation.endedAt).toLocaleString() : '-'}</div>
                        <div><strong>Duration:</strong> {selectedEntry.appointment?.consultation?.durationMinutes != null ? `${selectedEntry.appointment.consultation.durationMinutes} minutes` : '-'}</div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '28px 10px',
                  color: '#718096',
                  fontSize: 13,
                }}>
                  <UserRound size={34} />
                  <p>Select a patient from the queue to view details.</p>
                </div>
              )}
            </section>

            <section style={{
              ...styles.card,
              border: activeEntry ? '1px solid #a8d9bd' : '1px solid #e7ebf2',
            }}>
              <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>
                <Activity size={19} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                Active Consultation
              </h2>

              {activeEntry ? (
                <>
                  <div style={{
                    background: '#e8f7ef',
                    padding: 14,
                    borderRadius: 10,
                    marginBottom: 15,
                  }}>
                    <div style={{ fontSize: 12, color: '#167044' }}>
                      CURRENTLY CONSULTING
                    </div>
                    <div style={{ fontWeight: 750, fontSize: 16, marginTop: 5 }}>
                      {getPatientName(activeEntry)}
                    </div>
                    <div style={{ fontSize: 12, color: '#526174', marginTop: 4 }}>
                      Token: {activeEntry.tokenCode}
                    </div>
                    <div style={{
                      fontSize: 27,
                      fontWeight: 750,
                      color: '#176b55',
                      fontVariantNumeric: 'tabular-nums',
                      marginTop: 12,
                    }}>
                      {formatDuration(elapsedSeconds)}
                    </div>
                    <div style={{ fontSize: 11, color: '#718096' }}>
                      Consultation elapsed time
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 11 }}>
                    <label style={{ fontSize: 12, fontWeight: 650 }}>
                      Diagnosis
                      <textarea
                        style={{ ...styles.input, display: 'block', marginTop: 6, minHeight: 65, resize: 'vertical' }}
                        value={diagnosis}
                        onChange={e => setDiagnosis(e.target.value)}
                        placeholder="Enter diagnosis..."
                      />
                    </label>

                    <label style={{ fontSize: 12, fontWeight: 650 }}>
                      Prescription
                      <textarea
                        style={{ ...styles.input, display: 'block', marginTop: 6, minHeight: 75, resize: 'vertical' }}
                        value={prescription}
                        onChange={e => setPrescription(e.target.value)}
                        placeholder="Enter prescription..."
                      />
                    </label>

                    <label style={{ fontSize: 12, fontWeight: 650 }}>
                      Consultation Notes
                      <textarea
                        style={{ ...styles.input, display: 'block', marginTop: 6, minHeight: 75, resize: 'vertical' }}
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        placeholder="Enter consultation notes..."
                      />
                    </label>

                    <button
                      style={{
                        ...styles.primaryButton,
                        background: '#176b55',
                        width: '100%',
                        marginTop: 4,
                      }}
                      disabled={actionLoading}
                      onClick={handleComplete}
                    >
                      <Check size={17} />
                      {actionLoading ? 'Processing...' : 'Complete Consultation'}
                    </button>
                  </div>
                </>
              ) : (
                <div style={{
                  textAlign: 'center',
                  padding: '24px 8px',
                  color: '#718096',
                }}>
                  <Clock size={34} />
                  <p style={{ fontSize: 13 }}>
                    No active consultation. Start when Admin calls a patient.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginTop: 20,
          color: '#718096',
          fontSize: 11,
        }}>
          <span>
            <FileText size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            MediQueue AI — Less Waiting, Better Care.
          </span>
          <span>
            <Activity size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            Queue updates are synchronized with Admin.
          </span>
        </div>
      </main>

      <style>{`
        @media (max-width: 900px) {
          .doctor-dashboard-columns {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 600px) {
          .doctor-dashboard-columns {
            display: grid !important;
          }
        }
      `}</style>
    </div>
  );
}