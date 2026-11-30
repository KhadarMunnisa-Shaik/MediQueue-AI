import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { AlertTriangle, CheckCircle, ShieldAlert } from 'lucide-react';

export default function AdminEmergencies() {
  const [emergencies, setEmergencies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    departmentId: '',
    title: '',
    description: '',
    priority: 'EMERGENCY',
    delayImpactMinutes: 30,
  });

  const fetchData = async () => {
    try {
      const [emRes, deptRes] = await Promise.all([
        api.get('/admin/emergencies'),
        api.get('/admin/departments'),
      ]);
      if (emRes.data.success) setEmergencies(emRes.data.data);
      if (deptRes.data.success) setDepartments(deptRes.data.data);
    } catch (err) {
      console.error('Error fetching emergency data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/emergencies', formData);
      if (res.data.success) {
        setShowModal(false);
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record emergency.');
    }
  };

  const handleResolve = async (id) => {
    try {
      const res = await api.patch(`/admin/emergencies/${id}/resolve`);
      if (res.data.success) {
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resolve emergency.');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Emergency & Priority Triage Events</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Declare emergency disruptions to automatically recalibrate outpatient queues and ETAs
          </p>
        </div>
        <button className="btn-danger" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => setShowModal(true)}>
          <ShieldAlert size={18} /> Declare Emergency Event
        </button>
      </div>

      {showModal && (
        <div className="card" style={{ marginBottom: '24px', padding: '24px', border: '1px solid var(--danger)' }}>
          <h3 style={{ color: 'var(--danger)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={20} /> New Emergency Triage Event
          </h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label>Emergency Title *</label>
                <input required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. Code Blue - Cardiac Trauma" />
              </div>
              <div className="input-group">
                <label>Affected Department</label>
                <select value={formData.departmentId} onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}>
                  <option value="">Hospital-Wide (All OPDs)</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label>Priority Level</label>
                <select value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                  <option value="EMERGENCY">EMERGENCY (Critical)</option>
                  <option value="URGENT">URGENT (High)</option>
                </select>
              </div>
              <div className="input-group">
                <label>Queue Delay Impact (Minutes)</label>
                <input type="number" min="10" max="120" value={formData.delayImpactMinutes} onChange={(e) => setFormData({ ...formData, delayImpactMinutes: e.target.value })} />
              </div>
            </div>

            <div className="input-group">
              <label>Description / Incident Notes</label>
              <textarea rows="2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Clinical details and divert instructions..." />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-danger">Broadcast & Recalculate Queues</button>
              <button type="button" className="btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Incident Title</th>
                <th>Affected Dept</th>
                <th>Priority</th>
                <th>Delay Impact</th>
                <th>Logged At</th>
                <th>Status</th>
                <th>Resolution</th>
              </tr>
            </thead>
            <tbody>
              {emergencies.map((em) => (
                <tr key={em.id}>
                  <td><strong>{em.title}</strong></td>
                  <td>{em.department?.name || 'Hospital-Wide'}</td>
                  <td>
                    <span className="badge badge-CANCELLED">{em.priority}</span>
                  </td>
                  <td>+{em.delayImpactMinutes} mins added to ETA</td>
                  <td>{new Date(em.createdAt).toLocaleTimeString()}</td>
                  <td>
                    <span className={`badge badge-${em.isActive ? 'CANCELLED' : 'COMPLETED'}`}>
                      {em.isActive ? 'ACTIVE' : 'RESOLVED'}
                    </span>
                  </td>
                  <td>
                    {em.isActive ? (
                      <button className="btn-primary" style={{ fontSize: '0.75rem', padding: '4px 8px' }} onClick={() => handleResolve(em.id)}>
                        Mark Resolved
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>Resolved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
