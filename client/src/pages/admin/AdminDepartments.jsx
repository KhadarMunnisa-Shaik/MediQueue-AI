import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Plus, Check, Edit2 } from 'lucide-react';

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({ name: '', code: '', description: '', avgConsultMinutes: 15 });
  const [loading, setLoading] = useState(true);

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/admin/departments');
      if (res.data.success) {
        setDepartments(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching departments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/admin/departments', formData);
      if (res.data.success) {
        setShowAddModal(false);
        setFormData({ name: '', code: '', description: '', avgConsultMinutes: 15 });
        fetchDepartments();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create department.');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Hospital Departments</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Configure medical specialties and consultation durations</p>
        </div>
        <button className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => setShowAddModal(true)}>
          <Plus size={18} /> Add Department
        </button>
      </div>

      {showAddModal && (
        <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Add Medical Specialty</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div className="input-group">
                <label>Department Name *</label>
                <input required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Neurology" />
              </div>
              <div className="input-group">
                <label>Code (Short) *</label>
                <input required value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} placeholder="e.g. NEURO" />
              </div>
              <div className="input-group">
                <label>Avg Consult (mins)</label>
                <input type="number" min="5" max="60" value={formData.avgConsultMinutes} onChange={(e) => setFormData({ ...formData, avgConsultMinutes: e.target.value })} />
              </div>
            </div>
            <div className="input-group">
              <label>Description</label>
              <input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Specialty details..." />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" className="btn-primary">Save Department</button>
              <button type="button" className="btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Department Name</th>
                <th>Avg Consult Time</th>
                <th>Active Doctors</th>
                <th>Appointments Handled</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((dept) => (
                <tr key={dept.id}>
                  <td><strong>{dept.code}</strong></td>
                  <td>{dept.name}</td>
                  <td>{dept.avgConsultMinutes} mins</td>
                  <td>{dept._count?.doctors || 0} specialists</td>
                  <td>{dept._count?.appointments || 0}</td>
                  <td>
                    <span className={`badge badge-${dept.isActive ? 'COMPLETED' : 'CANCELLED'}`}>
                      {dept.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </span>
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
