import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Sliders, Save, CheckCircle, Info } from 'lucide-react';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    missedGracePeriodMinutes: 15,
    reminderLeadHours: 24,
    defaultConsultMinutes: 15,
    allowPatientReentry: true,
    aiModelEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  const fetchSettings = async () => {
    try {
      const res = await api.get('/admin/settings');
      if (res.data.success) {
        setSettings(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await api.post('/admin/settings', settings);
      if (res.data.success) {
        setStatusMsg('Hospital operational settings saved to database.');
      }
    } catch (err) {
      alert('Failed to save settings.');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Hospital Operational Settings</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Configure queue grace periods, reminder intervals, and automated re-entry policies
        </p>
      </div>

      {statusMsg && (
        <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: '14px', borderRadius: 'var(--radius)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle size={18} /> {statusMsg}
        </div>
      )}

      <div className="card" style={{ maxWidth: '700px', padding: '32px' }}>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Missed Token Grace Period (Minutes)</label>
            <input
              type="number"
              min="5"
              max="60"
              value={settings.missedGracePeriodMinutes}
              onChange={(e) => setSettings({ ...settings, missedGracePeriodMinutes: e.target.value })}
            />
            <small style={{ color: 'var(--text-muted)' }}>Duration before a called patient is automatically marked as SKIPPED/No-Show.</small>
          </div>

          <div className="input-group" style={{ marginTop: '16px' }}>
            <label>Appointment Reminder Lead Time (Hours)</label>
            <input
              type="number"
              min="1"
              max="72"
              value={settings.reminderLeadHours}
              onChange={(e) => setSettings({ ...settings, reminderLeadHours: e.target.value })}
            />
            <small style={{ color: 'var(--text-muted)' }}>Hours before appointment time to dispatch transactional reminder email.</small>
          </div>

          <div className="input-group" style={{ marginTop: '16px' }}>
            <label>Default Consultation Baseline (Minutes)</label>
            <input
              type="number"
              min="5"
              max="60"
              value={settings.defaultConsultMinutes}
              onChange={(e) => setSettings({ ...settings, defaultConsultMinutes: e.target.value })}
            />
            <small style={{ color: 'var(--text-muted)' }}>Cold-start duration heuristic per patient when doctor historical duration is unavailable.</small>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.allowPatientReentry}
                onChange={(e) => setSettings({ ...settings, allowPatientReentry: e.target.checked })}
              />
              <span style={{ fontWeight: '500' }}>Allow Authorized Returning Patient Queue Re-entry</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.aiModelEnabled}
                onChange={(e) => setSettings({ ...settings, aiModelEnabled: e.target.checked })}
              />
              <span style={{ fontWeight: '500' }}>Enable Random Forest Machine Learning Model for ETAs</span>
            </label>
          </div>

          <button type="submit" className="btn-admin" style={{ marginTop: '24px', padding: '12px 24px' }}>
            <Save size={16} /> Save Operational Configuration
          </button>
        </form>
      </div>
    </div>
  );
}
