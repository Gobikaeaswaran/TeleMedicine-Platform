import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LanguageProvider } from './hooks/useLanguage';
import Login from './pages/Login';
import Register from './pages/Register';
import LandingPage from './pages/LandingPage';
import AdminExactDashboard from './pages/admin/AdminExactDashboard';
import DoctorExactDashboard from './pages/doctor/DoctorExactDashboard';
import DoctorProfile from './pages/doctor/DoctorProfile';
import PatientExactDashboard from './pages/patient/PatientExactDashboard';
import FindDoctors from './pages/patient/FindDoctors';
import Checkout from './pages/patient/Checkout';
import Appointments from './pages/patient/Appointments';
import PatientPrescriptions from './pages/patient/Prescriptions';
import PatientRecords from './pages/patient/HealthRecords';
import ConsultationRoom from './pages/ConsultationRoom';
import TopHeader from './components/TopHeader';
import Sidebar from './components/Sidebar';

const dashboardForRole = (role) => {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'doctor') return '/doctor/dashboard';
  if (role === 'patient') return '/patient/dashboard';
  return '/login';
};

const AuthLoading = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
    Loading your secure portal...
  </div>
);

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();

  if (loading) return <AuthLoading />;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={dashboardForRole(user.role)} replace />;
  }

  return children;
};

const PublicEntry = () => {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoading />;
  return user ? <Navigate to={dashboardForRole(user.role)} replace /> : <LandingPage />;
};

const AuthPage = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoading />;
  return user ? <Navigate to={dashboardForRole(user.role)} replace /> : children;
};

const PatientPage = ({ children }) => (
  <div className="h-screen overflow-hidden bg-slate-50 flex flex-col">
    <TopHeader portalTitle="TeleMedCare" roleLabel="Patient" />
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <Sidebar activeRole="patient" />
      <main className="min-w-0 flex-1 min-h-0 overflow-y-auto">{children}</main>
    </div>
  </div>
);

function AppContent() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <Routes>
      <Route path="/" element={<PublicEntry />} />
      <Route path="/login" element={<AuthPage><Login /></AuthPage>} />
      <Route path="/register" element={<AuthPage><Register /></AuthPage>} />

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminExactDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

      <Route
        path="/doctor/dashboard"
        element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <DoctorExactDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route path="/doctor" element={<Navigate to="/doctor/dashboard" replace />} />
      <Route
        path="/doctor/profile"
        element={
          <ProtectedRoute allowedRoles={['doctor']}>
            <DoctorProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/patient/dashboard"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <PatientExactDashboard onLogout={handleLogout} />
          </ProtectedRoute>
        }
      />
      <Route path="/patient" element={<Navigate to="/patient/dashboard" replace />} />
      <Route
        path="/patient/find-doctors"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <FindDoctors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/appointments"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <PatientPage><Appointments /></PatientPage>
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/prescriptions"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <PatientPage><PatientPrescriptions /></PatientPage>
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/records"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <PatientPage><PatientRecords /></PatientPage>
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/checkout"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Checkout />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/checkout/:appointmentId"
        element={
          <ProtectedRoute allowedRoles={['patient']}>
            <Checkout />
          </ProtectedRoute>
        }
      />

      <Route
        path="/consultation/:appointmentId"
        element={
          <ProtectedRoute allowedRoles={['patient', 'doctor']}>
            <ConsultationRoom />
          </ProtectedRoute>
        }
      />
      <Route
        path="/consultation"
        element={
          <ProtectedRoute allowedRoles={['patient', 'doctor']}>
            <ConsultationRoom />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
