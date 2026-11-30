import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import PatientLogin from './pages/PatientLogin';
import PatientRegister from './pages/PatientRegister';
import PatientVerifyEmail from './pages/PatientVerifyEmail';
import PatientDashboard from './pages/PatientDashboard';
import BookAppointment from './pages/BookAppointment';
import PatientProfileCompletion from './pages/PatientProfileCompletion';

import AdminLogin from './pages/AdminLogin';
import AdminLayout from './layouts/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminAppointments from './pages/admin/AdminAppointments';
import AdminLiveQueue from './pages/admin/AdminLiveQueue';
import AdminPredictions from './pages/admin/AdminPredictions';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminEmergencies from './pages/admin/AdminEmergencies';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminSystemHealth from './pages/admin/AdminSystemHealth';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';

import DoctorLogin from './pages/DoctorLogin';
import DoctorDashboard from './pages/DoctorDashboard';

import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/patient/register" element={<PatientRegister />} />
      <Route path="/patient/verify-email" element={<PatientVerifyEmail />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/doctor/login" element={<DoctorLogin />} />

      {/* Patient Protected Routes */}
      <Route element={<ProtectedRoute allowedRole="PATIENT" />}>
        <Route path="/patient/profile-completion" element={<PatientProfileCompletion />} />
        <Route path="/patient/dashboard" element={<PatientDashboard />} />
        <Route path="/patient/book" element={<BookAppointment />} />
      </Route>

      {/* Admin Protected Routes */}
      <Route element={<ProtectedRoute allowedRole="ADMIN" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminOverview />} />
          <Route path="appointments" element={<AdminAppointments />} />
          <Route path="queue" element={<AdminLiveQueue />} />
          <Route path="predictions" element={<AdminPredictions />} />
          <Route path="departments" element={<AdminDepartments />} />
          <Route path="doctors" element={<AdminDoctors />} />
          <Route path="emergencies" element={<AdminEmergencies />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="system-health" element={<AdminSystemHealth />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Route>

      {/* Doctor Protected Routes */}
      <Route element={<ProtectedRoute allowedRole="DOCTOR" />}>
        <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}