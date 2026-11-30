import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { UserPlus, Clock } from 'lucide-react';

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const initialForm = {
    departmentId: '',
    fullName: '',
    qualification: '',
    specialization: '',
    roomNumber: '',
    avgConsultMinutes: 15,
    email: '',
    password: '',
  };

  const [formData, setFormData] = useState(initialForm);
  const [accountData, setAccountData] = useState({
    email: '',
    password: '',
  });

  const fetchData = async () => {
    try {
      const [docRes, deptRes] = await Promise.all([
        api.get('/admin/doctors'),
        api.get('/admin/departments'),
      ]);

      if (docRes.data.success) {
        setDoctors(docRes.data.data);
      }

      if (deptRes.data.success) {
        setDepartments(deptRes.data.data);
        setFormData((f) => ({
          ...f,
          departmentId: f.departmentId || deptRes.data.data[0]?.id || '',
        }));
      }
    } catch (err) {
      console.error('Error fetching doctors data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      const res = await api.post('/admin/doctors', formData);

      if (res.data.success) {
        alert('Doctor and login account created successfully.');
        setShowAddModal(false);
        setFormData({
          ...initialForm,
          departmentId: departments[0]?.id || '',
        });
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create doctor.');
    }
  };

  const openAccountModal = (doctor) => {
    setSelectedDoctor(doctor);
    setAccountData({ email: '', password: '' });
    setShowAccountModal(true);
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();

    if (!selectedDoctor) return;

    try {
      const res = await api.post(
        `/admin/doctors/${selectedDoctor.id}/account`,
        accountData
      );

      if (res.data.success) {
        alert('Doctor login account created successfully.');
        setShowAccountModal(false);
        setSelectedDoctor(null);
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create login account.');
    }
  };

  const handleUpdateStatus = async (id, status, currentDelayMinutes) => {
    try {
      const res = await api.patch(`/admin/doctors/${id}/status`, {
        status,
        currentDelayMinutes,
      });

      if (res.data.success) {
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update doctor status.');
    }
  };

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        gap: '12px',
        flexWrap: 'wrap'
      }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>
            Doctors & Medical Staff Management
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Manage doctor accounts, availability, schedule delays and live queue recalculations
          </p>
        </div>

        <button
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          onClick={() => setShowAddModal(true)}
        >
          <UserPlus size={18} /> Register Doctor
        </button>
      </div>

      {showAddModal && (
        <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Register Doctor and Login Account</h3>

          <form onSubmit={handleCreate}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px'
            }}>
              <div className="input-group">
                <label>Doctor Full Name *</label>
                <input
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Dr. Jane Smith"
                />
              </div>

              <div className="input-group">
                <label>Department *</label>
                <select
                  required
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Qualification</label>
                <input
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  placeholder="MBBS, MD"
                />
              </div>

              <div className="input-group">
                <label>Sub-Specialization *</label>
                <input
                  required
                  value={formData.specialization}
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                  placeholder="Clinical Cardiology"
                />
              </div>

              <div className="input-group">
                <label>Room / Chamber No.</label>
                <input
                  value={formData.roomNumber}
                  onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                  placeholder="OPD-302"
                />
              </div>

              <div className="input-group">
                <label>Average Consultation (minutes)</label>
                <input
                  type="number"
                  min="1"
                  value={formData.avgConsultMinutes}
                  onChange={(e) => setFormData({ ...formData, avgConsultMinutes: e.target.value })}
                />
              </div>
            </div>

            <div style={{
              borderTop: '1px solid var(--border)',
              margin: '20px 0',
              paddingTop: '16px'
            }}>
              <h4 style={{ marginBottom: '12px' }}>Doctor Login Credentials</h4>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '16px'
              }}>
                <div className="input-group">
                  <label>Login Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="doctor@hospital.com"
                  />
                </div>

                <div className="input-group">
                  <label>Initial Password * (minimum 8 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Create initial password"
                  />
                </div>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                Share the initial login credentials securely with the Doctor.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn-primary" disabled={!departments.length}>
                Save Doctor and Create Account
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {showAccountModal && selectedDoctor && (
        <div className="card" style={{ marginBottom: '24px', padding: '24px' }}>
          <h3 style={{ marginBottom: '8px' }}>Create Doctor Login</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
            Create login credentials for {selectedDoctor.fullName}.
          </p>

          <form onSubmit={handleCreateAccount}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px'
            }}>
              <div className="input-group">
                <label>Login Email *</label>
                <input
                  type="email"
                  required
                  value={accountData.email}
                  onChange={(e) => setAccountData({ ...accountData, email: e.target.value })}
                  placeholder="doctor@hospital.com"
                />
              </div>

              <div className="input-group">
                <label>Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={accountData.password}
                  onChange={(e) => setAccountData({ ...accountData, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
              <button type="submit" className="btn-primary">
                Create Login Account
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setShowAccountModal(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Department</th>
                <th>Room</th>
                <th>Login Account</th>
                <th>Status</th>
                <th>Operational Delay</th>
                <th>Queue Calibration Controls</th>
              </tr>
            </thead>

            <tbody>
              {doctors.map((doc) => (
                <tr key={doc.id}>
                  <td>
                    <strong>{doc.fullName}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {doc.qualification}
                    </div>
                  </td>

                  <td>{doc.department?.name}</td>
                  <td>{doc.roomNumber || '—'}</td>

                  <td>
                    {doc.user?.email ? (
                      <span style={{ fontSize: '0.85rem' }}>{doc.user.email}</span>
                    ) : (
                      <button
                        className="btn-outline"
                        style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                        onClick={() => openAccountModal(doc)}
                      >
                        Create Login
                      </button>
                    )}
                  </td>

                  <td>
                    <select
                      value={doc.status}
                      onChange={(e) => handleUpdateStatus(
                        doc.id,
                        e.target.value,
                        doc.currentDelayMinutes
                      )}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <option value="AVAILABLE">AVAILABLE</option>
                      <option value="ON_BREAK">ON_BREAK</option>
                      <option value="OFF_DUTY">OFF_DUTY</option>
                      <option value="EMERGENCY_LEAVE">EMERGENCY_LEAVE</option>
                    </select>
                  </td>

                  <td>
                    <span style={{
                      fontWeight: '600',
                      color: doc.currentDelayMinutes > 0
                        ? 'var(--danger)'
                        : 'var(--text-main)'
                    }}>
                      +{doc.currentDelayMinutes} mins
                    </span>
                  </td>

                  <td>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        className="btn-outline"
                        style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                        onClick={() => handleUpdateStatus(
                          doc.id,
                          doc.status,
                          doc.currentDelayMinutes + 15
                        )}
                      >
                        <Clock size={12} /> +15m Delay
                      </button>

                      <button
                        className="btn-outline"
                        style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                        onClick={() => handleUpdateStatus(doc.id, doc.status, 0)}
                      >
                        Reset Delay
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {doctors.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>
                    No doctors found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}