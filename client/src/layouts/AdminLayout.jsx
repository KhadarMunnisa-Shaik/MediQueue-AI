import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarCheck,
  ListOrdered,
  Cpu,
  Building2,
  UserCog,
  AlertTriangle,
  Bell,
  HeartPulse,
  FileSpreadsheet,
  Sliders,
  LogOut,
  Activity
} from 'lucide-react';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/admin/dashboard', label: '1. Dashboard', icon: LayoutDashboard },
    { to: '/admin/appointments', label: '2. Appointments', icon: CalendarCheck },
    { to: '/admin/queue', label: '3. Live Queue', icon: ListOrdered },
    { to: '/admin/predictions', label: '4. AI Predictions', icon: Cpu },
    { to: '/admin/departments', label: '5. Departments', icon: Building2 },
    { to: '/admin/doctors', label: '6. Doctors & Staff', icon: UserCog },
    { to: '/admin/emergencies', label: '7. Emergencies', icon: AlertTriangle },
    { to: '/admin/notifications', label: '8. Notifications', icon: Bell },
    { to: '/admin/system-health', label: '9. System Health', icon: HeartPulse },
    { to: '/admin/reports', label: '10. Reports & Export', icon: FileSpreadsheet },
    { to: '/admin/settings', label: '11. Operational Settings', icon: Sliders },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-main)' }}>
      {/* Persistent Left Sidebar */}
      <aside style={{
        width: '260px',
        background: '#0f172a',
        color: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        position: 'sticky',
        top: 0,
        height: '100vh'
      }}>
        {/* Logo Banner */}
        <div style={{ padding: '24px 20px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Activity color="#38bdf8" size={26} />
          <div>
            <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>MediQueue AI</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Admin Command Center</div>
          </div>
        </div>

        {/* 10 Navigation Links */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '16px 12px' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                style={({ isActive }) => ({
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '6px',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  marginBottom: '4px',
                  color: isActive ? '#ffffff' : '#94a3b8',
                  background: isActive ? '#0284c7' : 'transparent',
                })}
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Admin Footer & Logout */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #1e293b', background: '#090d16' }}>
          <div style={{ fontSize: '0.85rem', fontWeight: '600', color: '#e2e8f0' }}>{user?.fullName}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '10px' }}>{user?.email}</div>
          <button
            onClick={logout}
            style={{
              width: '100%',
              background: '#ef4444',
              color: '#fff',
              padding: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              fontSize: '0.8rem'
            }}
          >
            <LogOut size={14} /> Exit Admin Portal
          </button>
        </div>
      </aside>

      {/* Main Administrative Workplace */}
      <main style={{ flex: 1, padding: '32px 40px', overflowY: 'auto', maxHeight: '100vh' }}>
        <Outlet />
      </main>
    </div>
  );
}
