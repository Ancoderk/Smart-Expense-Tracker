import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  // still checking localStorage → show nothing yet
  // prevents flash of login page for already-logged-in users
  if (loading) return (
    <div style={{
      minHeight: '100vh',
      background: '#fdf2f8',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#f472b6'
    }}>
      loading...
    </div>
  )

  // no user → kick to login
  if (!user) return <Navigate to="/login" replace />

  // user exists → render the actual page
  return children
}