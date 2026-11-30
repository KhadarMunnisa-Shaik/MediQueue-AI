import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Search, Filter, Calendar } from 'lucide-react';

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const res = await api.get(`/admin/appointments?${params.toString()}`);
      if (res.data.success) {
        setAppointments(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchAppointments();
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Master Appointment Directory</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Search, filter, and review all hospital bookings</p>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '16px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '6px', padding: '0 10px', flex: 1, background: '#fff' }}>
            <Search size={18} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Search by Patient Name, UHID, or Appt No..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ border: 'none', outline: 'none', padding: '10px', width: '100%' }}
            />
          </div>
          <button type="submit" className="btn-primary">Search</button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '10px 14px', borderRadius: '6px', border: '1px solid var(--border)' }}
        >
          <option value="">All Statuses</option>
          <option value="BOOKED">BOOKED</option>
          <option value="CHECKED_IN">CHECKED_IN</option>
          <option value="WAITING">WAITING</option>
          <option value="CONSULTING">CONSULTING</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
          <option value="NO_SHOW">NO_SHOW</option>
        </select>
      </div>

      {/* Appointments Table */}
      <div className="card" style={{ padding: '0' }}>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Appt No</th>
                <th>Patient Details</th>
                <th>Department</th>
                <th>Doctor</th>
                <th>Date & Slot</th>
                <th>Queue Token</th>
                <th>Status</th>
                <th>Consultation Record</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: '30px' }}>Loading appointments...</td></tr>
              ) : appointments.length === 0 ? (
                <tr><td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>No appointment records found matching criteria.</td></tr>
              ) : (
                [...appointments]
                  .sort((a, b) => {
                    const dateA = new Date(a.appointmentDate).toISOString().slice(0, 10);
                    const dateB = new Date(b.appointmentDate).toISOString().slice(0, 10);

                    const dateTimeA = `${dateA}T${a.slotTime}:00`;
                    const dateTimeB = `${dateB}T${b.slotTime}:00`;

                    return dateTimeA.localeCompare(dateTimeB);
                  })
                  .map((appt) => (
                  <tr key={appt.id}>
                    <td><strong>{appt.appointmentNo}</strong></td>
                    <td>
                      <div>{appt.patient?.user?.fullName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>UHID: {appt.patient?.uhid}</div>
                    </td>
                    <td>{appt.department?.name}</td>
                    <td>{appt.doctor?.fullName}</td>
                    <td>
                     {(() => {
                        const date = new Date(appt.appointmentDate)
                          .toISOString()
                          .slice(0, 10)
                          .split('-')
                          .reverse()
                          .join('-');

                        return `${date} ${appt.slotTime}`;
                      })()}
                    </td>
                    <td>
                      <span style={{ fontWeight: '700', color: 'var(--primary)' }}>
                        {appt.queueEntry?.tokenCode || '—'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${appt.status}`}>{appt.status}</span>
                    </td>
                    <td>
                      {appt.consultation ? (
                        <details>
                          <summary style={{ cursor: 'pointer', color: 'var(--primary)', fontWeight: 600 }}>
                            View Record
                          </summary>
                          <div style={{ minWidth: '220px', maxWidth: '300px', padding: '10px 0', fontSize: '0.82rem' }}>
                            <div><strong>Diagnosis:</strong> {appt.consultation.diagnosis || 'Not provided'}</div>
                            <div><strong>Prescription:</strong> {appt.consultation.prescription || 'Not provided'}</div>
                            <div><strong>Notes:</strong> {appt.consultation.notes || 'No additional notes'}</div>
                            <div><strong>Started:</strong> {appt.consultation.startedAt ? new Date(appt.consultation.startedAt).toLocaleString() : '-'}</div>
                            <div><strong>Ended:</strong> {appt.consultation.endedAt ? new Date(appt.consultation.endedAt).toLocaleString() : '-'}</div>
                            <div><strong>Duration:</strong> {appt.consultation.durationMinutes != null ? `${appt.consultation.durationMinutes} minutes` : '-'}</div>
                          </div>
                        </details>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not available</span>
                      )}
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
