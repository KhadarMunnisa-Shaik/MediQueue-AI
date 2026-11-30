import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { HeartPulse, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';

export default function AdminSystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/system-health');
      setHealth(res.data);
    } catch (err) {
      setHealth({
        success: false,
        status: 'OFFLINE',
        database: { status: 'ERROR', error: err.message },
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: '700' }}>System Health & Database Connectivity</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Authoritative connection monitoring for Express, Supabase PostgreSQL, and memory
          </p>
        </div>
        <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }} onClick={checkHealth}>
          <RefreshCw size={16} /> Re-run Diagnostics
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        {/* Backend Server Status */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>BACKEND SERVICE</span>
            {health?.status === 'HEALTHY' ? <CheckCircle2 color="var(--success)" size={22} /> : <XCircle color="var(--danger)" size={22} />}
          </div>
          <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            {health?.status === 'HEALTHY' ? 'Operational' : 'Degraded'}
          </h3>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Uptime: {health?.uptimeSeconds || 0} seconds
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Node Engine: {health?.server?.nodeVersion || 'v24'}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            RAM Footprint: {health?.server?.memoryUsageMB || 0} MB
          </div>
        </div>

        {/* Supabase Database Status */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>DATABASE CONNECTIVITY</span>
            {health?.database?.status === 'CONNECTED' ? <CheckCircle2 color="var(--success)" size={22} /> : <XCircle color="var(--danger)" size={22} />}
          </div>
          <h3 style={{ fontSize: '1.4rem', marginBottom: '8px' }}>
            {health?.database?.status === 'CONNECTED' ? 'Supabase Connected' : 'Disconnected'}
          </h3>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Engine: {health?.database?.provider || 'PostgreSQL'}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Query Latency: {health?.database?.latency || 'N/A'}
          </div>
          {health?.database?.error && (
            <div style={{ fontSize: '0.8rem', color: 'var(--danger)', marginTop: '8px' }}>
              Error: {health.database.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
