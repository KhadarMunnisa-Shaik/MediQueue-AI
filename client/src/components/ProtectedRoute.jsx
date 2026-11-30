import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ allowedRole }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        <p>Loading MediQueue AI Session...</p>
      </div>
    );
  }

  if (!user) {
    const loginPath =
      allowedRole === 'ADMIN' ? '/admin/login' :
      allowedRole === 'DOCTOR' ? '/doctor/login' :
      '/patient/login';

    return <Navigate to={loginPath} replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    if (user.role === 'ADMIN') {
      return <Navigate to="/admin/dashboard" replace />;
    }

    if (user.role === 'DOCTOR') {
      return <Navigate to="/doctor/dashboard" replace />;
    }

    if (user.role === 'PATIENT') {
      return <Navigate to="/patient/dashboard" replace />;
    }

    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;