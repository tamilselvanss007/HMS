import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Shell from './components/Shell';
import { useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import AdminPage from './pages/admin/AdminPage';
import DoctorPage from './pages/doctor/DoctorPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ReceptionistPage from './pages/receptionist/ReceptionistPage';
import PatientPage from './pages/PatientPage';
import LandingPage from './pages/LandingPage';

export default function App() {
  const { isAuthenticated } = useAuth();

  return (
    <ThemeProvider>
    <ToastProvider>
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Shell />
          </ProtectedRoute>
        }
      >
        <Route index element={<HomePage />} />

        <Route
          path="admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="doctor"
          element={
            <ProtectedRoute roles={['doctor']}>
              <DoctorPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="receptionist"
          element={
            <ProtectedRoute roles={['receptionist']}>
              <ReceptionistPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="patient"
          element={
            <ProtectedRoute roles={['patient']}>
              <PatientPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to={isAuthenticated ? '/dashboard' : '/'} replace />} />
    </Routes>
    </ToastProvider>
    </ThemeProvider>
  );
}
