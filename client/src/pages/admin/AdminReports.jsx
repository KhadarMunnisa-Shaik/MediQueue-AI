import React, { useState } from 'react';
import api from '../../services/api';
import { Download, FileText } from 'lucide-react';

export default function AdminReports() {
  const [startDate, setStartDate] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/admin/reports?startDate=${startDate}&endDate=${endDate}`);
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch (err) {
      alert('Failed to load report data.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    window.open(`/api/admin/reports?startDate=${startDate}&endDate=${endDate}&format=csv`, '_blank');
  };

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Hospital Operational Analytics & Reports</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Date-filtered consultation metrics, completion ratios, and verified CSV export
        </p>
      </div>

      {/* Date Filter Card */}
      <div className="card" style={{ padding: '20px', marginBottom: '28px', display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div className="input-group" style={{ marginBottom: 0 }}>
          <label>From Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="input-group" style={{ marginBottom: 0 }}>
          <label>To Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={fetchReport} disabled={loading}>
          {loading ? 'Generating...' : 'Generate Report'}
        </button>
        <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={handleExportCSV}>
          <Download size={16} /> Export to CSV
        </button>
      </div>

      {/* Report Summary KPIs */}
      {reportData && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <div className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Appointments</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '4px' }}>{reportData.totalAppointments}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Completed Consultations</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '4px', color: 'var(--success)' }}>{reportData.completedCount}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Cancelled Bookings</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '4px', color: 'var(--danger)' }}>{reportData.cancelledCount}</div>
          </div>
          <div className="card">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No-Shows</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '800', marginTop: '4px', color: 'var(--warning)' }}>{reportData.noShowCount}</div>
          </div>
        </div>
      )}

      {/* Report Records Table */}
      {reportData?.records && (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Appointment No</th>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Department</th>
                  <th>Doctor</th>
                  <th>Status</th>
                  <th>Token</th>
                </tr>
              </thead>
              <tbody>
                {reportData.records.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.appointmentNo}</strong></td>
                    <td>{new Date(r.appointmentDate).toISOString().slice(0, 10)}</td>
                    <td>{r.patient?.user?.fullName || 'N/A'}</td>
                    <td>{r.department?.name}</td>
                    <td>{r.doctor?.fullName}</td>
                    <td><span className={`badge badge-${r.status}`}>{r.status}</span></td>
                    <td>{r.queueEntry?.tokenCode || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
