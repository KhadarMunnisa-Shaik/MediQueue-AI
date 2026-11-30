import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Users, Clock, AlertTriangle, CheckCircle2, UserCheck, Stethoscope } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function AdminDashboardOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/dashboard-stats');
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching admin dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('ADMIN_QUEUE_UPDATE', fetchStats);
    socket.on('EMERGENCY_ALERT', fetchStats);
    return () => {
      socket.off('ADMIN_QUEUE_UPDATE');
      socket.off('EMERGENCY_ALERT');
    };
  }, [socket]);

  if (loading) return <div>Loading Admin Command Center...</div>;

  const kpis = [
    { label: "Today's Appointments", value: stats?.todayAppointments || 0, icon: Users, color: '#0284c7' },
    { label: 'Waiting in Live Queue', value: stats?.waitingPatients || 0, icon: Clock, color: '#f59e0b' },
    { label: 'Active Consultations', value: stats?.ongoingConsultations || 0, icon: Stethoscope, color: '#6366f1' },
    { label: 'Completed Consultations', value: stats?.completedConsultations || 0, icon: CheckCircle2, color: '#10b981' },
    { label: 'Active Duty Doctors', value: stats?.activeDoctors || 0, icon: UserCheck, color: '#0ea5e9' },
    { label: 'Active Emergency Events', value: stats?.activeEmergencies || 0, icon: AlertTriangle, color: '#ef4444' },
  ];

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>Hospital Operational Overview</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Real-time metrics, queue bottlenecks, and live workload distribution
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ background: `${kpi.color}15`, padding: '12px', borderRadius: '10px' }}>
                <Icon size={26} color={kpi.color} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{kpi.label}</div>
                <div style={{ fontSize: '1.6rem', fontWeight: '800', marginTop: '2px' }}>{kpi.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Workload Analytics Chart & Department Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Department Appointment Demand</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={stats?.departmentWorkload || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="appointmentsCount" name="Appointments" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '16px' }}>Department OPD Operational Summary</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Doctors</th>
                  <th>Total Bookings</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.departmentWorkload || []).map((dept) => (
                  <tr key={dept.id}>
                    <td><strong>{dept.name}</strong> ({dept.code})</td>
                    <td>{dept.doctorsCount} Specialists</td>
                    <td><span className="badge badge-BOOKED">{dept.appointmentsCount} Appts</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
