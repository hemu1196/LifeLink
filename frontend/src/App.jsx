import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

// Public Pages
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { EmergencyMapPage } from './pages/EmergencyMapPage';
import { SmartMatchPage } from './pages/SmartMatchPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { NotificationsPage } from './pages/NotificationsPage';

// Donor Pages
import { DonorDashboard } from './pages/Donor/DonorDashboard';
import { DonorProfile } from './pages/Donor/DonorProfile';
import { EligibilityCheck } from './pages/Donor/EligibilityCheck';
import { MyResponses } from './pages/Donor/MyResponses';
import { DonationHistory } from './pages/Donor/DonationHistory';

// Hospital Pages
import { HospitalDashboard } from './pages/Hospital/HospitalDashboard';
import { CreateRequest } from './pages/Hospital/CreateRequest';
import { ManageRequests } from './pages/Hospital/ManageRequests';
import { DonorResponses } from './pages/Hospital/DonorResponses';

// Blood Bank Pages
import { BloodBankDashboard } from './pages/BloodBank/BloodBankDashboard';
import { AddStock } from './pages/BloodBank/AddStock';
import { InventoryManager } from './pages/BloodBank/InventoryManager';

// Admin Pages
import { AdminDashboard } from './pages/Admin/AdminDashboard';
import { HospitalVerification } from './pages/Admin/HospitalVerification';

const AppLayout = ({ children }) => (
  <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
    <Navbar />
    <div style={{ display: 'flex', flex: 1 }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '24px', backgroundColor: '#F8FAFC', overflowY: 'auto' }}>
        {children}
      </main>
    </div>
    <Footer />
  </div>
);

export const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/emergency-board" element={<Navigate to="/" replace />} />
            <Route path="/map" element={<EmergencyMapPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signin" element={<Navigate to="/login" replace />} />
            <Route path="/sign-in" element={<Navigate to="/login" replace />} />
            <Route path="/register" element={<Register />} />
            <Route path="/smart-match" element={<SmartMatchPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />

            {/* Authenticated Global Routes */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Donor Routes */}
            <Route
              path="/donor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DonorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donor/profile"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DonorProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donor/eligibility"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <EligibilityCheck />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donor/responses"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <MyResponses />
                </ProtectedRoute>
              }
            />
            <Route
              path="/donor/history"
              element={
                <ProtectedRoute allowedRoles={['donor']}>
                  <DonationHistory />
                </ProtectedRoute>
              }
            />

            {/* Hospital Routes */}
            <Route
              path="/hospital/dashboard"
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <HospitalDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hospital/create-request"
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <CreateRequest />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hospital/manage-requests"
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <ManageRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hospital/responses"
              element={
                <ProtectedRoute allowedRoles={['hospital']}>
                  <DonorResponses />
                </ProtectedRoute>
              }
            />

            {/* Blood Bank Routes */}
            <Route
              path="/blood-bank/dashboard"
              element={
                <ProtectedRoute allowedRoles={['blood_bank']}>
                  <BloodBankDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/blood-bank/add-stock"
              element={
                <ProtectedRoute allowedRoles={['blood_bank']}>
                  <AddStock />
                </ProtectedRoute>
              }
            />
            <Route
              path="/blood-bank/inventory"
              element={
                <ProtectedRoute allowedRoles={['blood_bank']}>
                  <InventoryManager />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/verifications"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <HospitalVerification />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
