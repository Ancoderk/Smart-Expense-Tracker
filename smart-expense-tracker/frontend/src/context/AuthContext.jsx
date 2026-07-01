import { createContext, useContext, useState, useEffect } from 'react'
import { getMe } from '../api/auth'

// the "box" that holds auth state
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)
  // loading=true initially because we're checking if user is already logged in

  useEffect(() => {
    // on app start → check if token exists in localStorage
    // if yes → fetch user profile to verify token is still valid
    // this is what keeps user logged in after page refresh
    const token = localStorage.getItem('access_token')
    if (token) {
      getMe()
        .then(userData => setUser(userData))
        .catch(() => {
          // token exists but is invalid/expired → clean up
          localStorage.removeItem('access_token')
          localStorage.removeItem('user')
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = (token, userData) => {
    // called after successful login
    // saves token → updates user state → entire app knows user is logged in
    localStorage.setItem('access_token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
  }

  const logout = () => {
    // clears everything → user state becomes null
    // protected routes will redirect to /login automatically
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// custom hook — components call useAuth() instead of useContext(AuthContext)
// cleaner and safer
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}