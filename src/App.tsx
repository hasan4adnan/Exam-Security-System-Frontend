import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { DemoModeProvider } from './contexts/DemoModeContext'
import ErrorBoundary from './components/ErrorBoundary'
import Login from './pages/Login'
import AdminLayout from './layouts/AdminLayout'
import ProctorLayout from './layouts/ProctorLayout'
import AdminRoute from './components/AdminRoute'
import ProctorRoute from './components/ProctorRoute'

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard'
import AdminExams from './pages/admin/Exams'
import AdminRooms from './pages/admin/Rooms'
import AdminSessions from './pages/admin/Sessions'
import AdminStudents from './pages/admin/Students'
import AdminSeating from './pages/admin/Seating'
import AdminReports from './pages/admin/Reports'

// Proctor Pages
import ProctorSessions from './pages/proctor/Sessions'
import ProctorCheckIn from './pages/proctor/CheckIn'
import ProctorViolations from './pages/proctor/Violations'
import ProctorReports from './pages/proctor/Reports'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <DemoModeProvider>
            <BrowserRouter>
            <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="exams" element={<AdminExams />} />
            <Route path="rooms" element={<AdminRooms />} />
            <Route path="sessions" element={<AdminSessions />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="seating" element={<AdminSeating />} />
            <Route path="reports" element={<AdminReports />} />
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
          </Route>

          <Route
            path="/proctor"
            element={
              <ProctorRoute>
                <ProctorLayout />
              </ProctorRoute>
            }
          >
            <Route path="sessions" element={<ProctorSessions />} />
            <Route path="checkin" element={<ProctorCheckIn />} />
            <Route path="violations" element={<ProctorViolations />} />
            <Route path="reports" element={<ProctorReports />} />
            <Route index element={<Navigate to="/proctor/sessions" replace />} />
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
            </Routes>
          </BrowserRouter>
        </DemoModeProvider>
      </ToastProvider>
    </AuthProvider>
  </ErrorBoundary>
  )
}

export default App

