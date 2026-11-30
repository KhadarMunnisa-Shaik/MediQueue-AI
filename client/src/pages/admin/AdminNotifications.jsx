import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Send, Bell } from 'lucide-react';

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/admin/notifications');
      if (res.data.success) {
        setNotifications(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/notifications/broadcast', { title, message });
      if (res.data.success) {
        setStatusMsg(res.data.message);
        setTitle('');
        setMessage('');
        fetchNotifications();
      }
    } catch (err) {
      alert('Failed to send broadcast.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Hospital Notifications & Announcements</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Broadcast alerts to patient dashboards and inspect system-generated alerts
        </p>
      </div>

      {statusMsg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
          {statusMsg}
        </div>
      )}

      {/* Broadcast Form */}
      <div className="card" style={{ marginBottom: '32px', padding: '24px' }}>
        <h3 style={{ marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Send size={18} color="var(--primary)" /> Send Global Broadcast Announcement
        </h3>
        <form onSubmit={handleBroadcast}>
          <div className="input-group">
            <label>Announcement Title *</label>
            <input required placeholder="e.g. Minor Delay in OPD Wing A due to weather" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="input-group">
            <label>Announcement Message *</label>
            <textarea required rows="2" placeholder="Detailed message for patient portals..." value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <button type="submit" className="btn-primary" style={{ padding: '10px 20px' }}>
            Dispatch to All Patient Dashboards
          </button>
        </form>
      </div>

      {/* Notifications Audit Table */}
      <h3 style={{ marginBottom: '14px' }}>Recent System Notification Logs</h3>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Title</th>
                <th>Message Content</th>
                <th>Type</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((n) => (
                <tr key={n.id}>
                  <td><strong>{n.user?.fullName || 'Patient'}</strong></td>
                  <td>{n.title}</td>
                  <td>{n.message}</td>
                  <td><span className="badge badge-BOOKED">{n.type}</span></td>
                  <td>{new Date(n.createdAt).toLocaleTimeString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
