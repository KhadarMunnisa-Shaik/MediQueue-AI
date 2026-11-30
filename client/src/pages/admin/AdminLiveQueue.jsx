import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Bell, XCircle, Volume2, Clock, RotateCcw } from 'lucide-react';

export default function AdminLiveQueue() {
  const [queueEntries, setQueueEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const socket = useSocket();

  const fetchLiveQueue = async () => {
    try {
      const res = await api.get('/admin/queue');

      if (res.data.success) {
        setQueueEntries(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching live queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveQueue();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('ADMIN_QUEUE_UPDATE', fetchLiveQueue);

    return () => {
      socket.off('ADMIN_QUEUE_UPDATE', fetchLiveQueue);
    };
  }, [socket]);

  const handleNotify = async (id) => {
    try {
      const res = await api.post(`/admin/queue/${id}/notify`);

      if (res.data.success) {
        setActionMsg(
          'Patient has been notified. Queue status remains unchanged.'
        );
        fetchLiveQueue();
      }
    } catch (err) {
      alert(
        err.response?.data?.message || 'Failed to notify patient.'
      );
    }
  };

  const handleCall = async (id) => {
    try {
      const res = await api.post(`/admin/queue/${id}/call`);

      if (res.data.success) {
        setActionMsg(
          'Patient token called. The medical consultation has not been started.'
        );
        fetchLiveQueue();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to call patient.');
    }
  };

  const handleNoShow = async (id) => {
    if (
      !window.confirm(
        'Has the patient failed to respond after being notified or called? Mark this patient as No-Show?'
      )
    ) {
      return;
    }

    try {
      const res = await api.post(`/admin/queue/${id}/noshow`);

      if (res.data.success) {
        setActionMsg(
          'Patient marked as No-Show. Remaining queue positions and waiting times have been recalculated.'
        );
        await fetchLiveQueue();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to mark patient as No-Show.');
    }
  };

  const handleReinsert = async (id) => {
    if (
      !window.confirm(
        'Reinsert this No-Show patient into the live queue? The patient will join behind existing patients of the same priority.'
      )
    ) {
      return;
    }

    try {
      const res = await api.post(`/admin/queue/${id}/reinsert`);

      if (res.data.success) {
        setActionMsg(
          'Patient successfully reinserted. Queue positions and estimated waiting times have been recalculated.'
        );
        await fetchLiveQueue();
      }
    } catch (err) {
      alert(
        err.response?.data?.message || 'Failed to reinsert patient.'
      );
    }
  };

  const handleCancel = async (id) => {
    const reason = window.prompt(
      'Enter the reason for cancelling this appointment:',
      'Cancelled by clinic admin'
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert('Please enter a cancellation reason.');
      return;
    }

    try {
      const res = await api.post(`/admin/queue/${id}/cancel`, {
        reason: reason.trim(),
      });

      if (res.data.success) {
        setActionMsg(
          'Appointment cancelled. Remaining queue positions and waiting times have been recalculated.'
        );
        await fetchLiveQueue();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel appointment.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>
          Live Outpatient Queue Manager
        </h1>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Notify and call patients, manage no-shows, and cancel appointments
          when necessary.
        </p>
      </div>

      {actionMsg && (
        <div
          style={{
            background: 'var(--success-bg)',
            color: 'var(--success)',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '16px',
          }}
        >
          {actionMsg}
        </div>
      )}

      <div className="card" style={{ padding: '0' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Position</th>
                <th>Token</th>
                <th>Patient Name</th>
                <th>Assigned Doctor</th>
                <th>Wait Estimate</th>
                <th>Status</th>
                <th>Operational Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    style={{ textAlign: 'center', padding: '30px' }}
                  >
                    Loading live queue...
                  </td>
                </tr>
              ) : queueEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    style={{
                      textAlign: 'center',
                      padding: '30px',
                      color: 'var(--text-muted)',
                    }}
                  >
                    No patients currently waiting in the live queue.
                  </td>
                </tr>
              ) : (
                queueEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <strong>#{entry.position}</strong>
                    </td>

                    <td>
                      <span
                        style={{
                          fontSize: '1.1rem',
                          fontWeight: '800',
                          color: 'var(--primary)',
                        }}
                      >
                        {entry.tokenCode}
                      </span>
                    </td>

                    <td>
                      {entry.appointment?.patient?.user?.fullName ||
                        'Walk-in'}
                    </td>

                    <td>{entry.doctor?.fullName || 'Not assigned'}</td>

                    <td>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <Clock size={14} /> ~
                        {entry.estimatedWaitMinutes ?? 0} mins
                      </div>
                    </td>

                    <td>
                      <span className={`badge badge-${entry.status}`}>
                        {entry.status}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        {['WAITING', 'CALLED'].includes(entry.status) && (
                          <>
                            <button
                              type="button"
                              className="btn-outline"
                              style={{
                                padding: '6px 10px',
                                fontSize: '0.8rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              onClick={() => handleNotify(entry.id)}
                            >
                              <Bell size={14} /> Notify
                            </button>

                            {entry.status === 'WAITING' && (
                              <button
                                type="button"
                                className="btn-outline"
                                style={{
                                  padding: '6px 10px',
                                  fontSize: '0.8rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                }}
                                onClick={() => handleCall(entry.id)}
                              >
                                <Volume2 size={14} /> Call
                              </button>
                            )}



                            <button
                              type="button"
                              className="btn-danger"
                              style={{
                                padding: '6px 10px',
                                fontSize: '0.8rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              onClick={() => handleNoShow(entry.id)}
                            >
                              <XCircle size={14} /> No-show
                            </button>

                            <button
                              type="button"
                              className="btn-danger"
                              style={{
                                padding: '6px 10px',
                                fontSize: '0.8rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                              onClick={() => handleCancel(entry.id)}
                            >
                              <XCircle size={14} /> Cancel
                            </button>
                          </>
                        )}



                        {entry.status === 'SKIPPED' && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{
                              padding: '6px 10px',
                              fontSize: '0.8rem',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                            onClick={() => handleReinsert(entry.id)}
                          >
                            <RotateCcw size={14} /> Reinsert
                          </button>
                        )}

                        {['CANCELLED', 'COMPLETED'].includes(entry.status) && (
                          <span
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: '0.8rem',
                            }}
                          >
                            No actions available
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}