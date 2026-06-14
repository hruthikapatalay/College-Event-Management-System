import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute, PublicRoute } from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/layouts/DashboardLayout';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import EventsPage from '@/pages/events/EventsPage';
import CreateEventPage from '@/pages/events/CreateEventPage';
import ManageEventPage from '@/pages/events/ManageEventPage';
import AttendancePage from '@/pages/attendance/AttendancePage';
import CertificatesPage from '@/pages/certificates/CertificatesPage';
import ReportsPage from '@/pages/reports/ReportsPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import StudentsPage from '@/pages/students/StudentsPage';
import SearchPage from '@/pages/search/SearchPage';
import MyRegistrationsPage from '@/pages/registrations/MyRegistrationsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/create" element={<CreateEventPage />} />
            <Route path="/events/:id" element={<ManageEventPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/certificates" element={<CertificatesPage />} />
            <Route path="/my-registrations" element={<MyRegistrationsPage />} />
            <Route path="/search" element={<SearchPage />} />

            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
