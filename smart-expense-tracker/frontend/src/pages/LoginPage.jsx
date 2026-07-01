import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loginUser } from '../api/auth'
import { getMe } from '../api/auth'
import styles from './LoginPage.module.css'

export default function LoginPage() {
  const navigate  = useNavigate()
  const { login } = useAuth()

  const [form, setForm]           = useState({ email: '', password: '' })
  const [errors, setErrors]       = useState({})
  const [globalError, setGlobal]  = useState('')
  const [loading, setLoading]     = useState(false)
  const [showPass, setShowPass]   = useState(false)
  const [failCount, setFailCount] = useState(0)

  const validate = () => {
    const e = {}
    if (!form.email)    e.email    = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email'
    if (!form.password) e.password = 'Password is required'
    return e
  }

  const handleSubmit = async () => {
    // clear previous errors
    setGlobal('')
    setErrors({})

    // frontend validation first — no point hitting API if fields empty
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    // brute force protection — after 3 fails, lock for 30s
    if (failCount >= 3) {
      setGlobal('Too many failed attempts. Please wait 30 seconds.')
      setTimeout(() => setFailCount(0), 30000)
      return
    }

    setLoading(true)
    try {
      // hit /auth/login → get token
      const data = await loginUser(form)

      // immediately fetch user profile with new token
      // so we have user object ready before redirecting
      localStorage.setItem('access_token', data.access_token)
      const userData = await getMe()

      // save to context → entire app knows user is logged in
      login(data.access_token, userData)
      navigate('/')

    } catch (err) {
      setFailCount(f => f + 1)
      const msg = err.response?.data?.detail
      // backend sends specific messages — show them directly
      if (msg === 'Invalid email or password') {
        setGlobal('Wrong email or password. Please try again.')
      } else if (err.response?.status === 400) {
        setGlobal('Account is deactivated. Contact support.')
      } else {
        setGlobal('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  // submit on Enter key press
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit()
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>

        {/* Logo */}
        <div className={styles.logo}>
          <span className={styles.logoEmoji}>🌸</span>
          <h1 className={styles.logoTitle}>Smart Expense Tracker</h1>
          <p className={styles.logoSub}>welcome back!</p>
        </div>

        <div className={styles.form}>

          {/* Global error — shows backend errors */}
          {globalError && (
            <div className={styles.globalError}>{globalError}</div>
          )}

          {/* Email */}
          <div className={styles.field}>
            <label className={styles.label}>email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              onKeyDown={handleKeyDown}
              className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
            />
            {errors.email && <p className={styles.errorText}>{errors.email}</p>}
          </div>

          {/* Password with show/hide toggle */}
          <div className={styles.field}>
            <label className={styles.label}>password</label>
            <div className={styles.passwordWrapper}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                onKeyDown={handleKeyDown}
                className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
              />
              {/* show/hide password — important UX for mobile */}
              <button
                className={styles.passwordToggle}
                onClick={() => setShowPass(s => !s)}
                type="button"
              >
                {showPass ? 'hide' : 'show'}
              </button>
            </div>
            {errors.password && <p className={styles.errorText}>{errors.password}</p>}
          </div>

          {/* Forgot password */}
          <div style={{ textAlign: 'right', marginTop: '-0.5rem' }}>
            <button
              className={styles.link}
              onClick={() => navigate('/forgot-password')}
            >
              forgot password?
            </button>
          </div>

          {/* Submit */}
          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'signing in...' : 'sign in'}
          </button>

        </div>

        {/* Switch to register */}
        <div className={styles.footer}>
          don't have an account?{' '}
          <button className={styles.link} onClick={() => navigate('/register')}>
            sign up
          </button>
        </div>

      </div>
    </div>
  )
}