import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import CalendarPage from './pages/CalendarPage'
import DayPage from './pages/DayPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

export default function App() {
  const { user } = useAuth()

  return (
    <Routes>
      {/* public routes — redirect to home if already logged in */}
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <RegisterPage />}
      />

      {/* protected routes — redirect to login if not logged in */}
      <Route path="/" element={
        <ProtectedRoute><CalendarPage /></ProtectedRoute>
      }/>
      <Route path="/day/:date" element={
        <ProtectedRoute><DayPage /></ProtectedRoute>
      }/>

      {/* catch all unknown URLs */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}