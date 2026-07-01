import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { registerUser, loginUser, getMe } from '../api/auth'
import styles from './LoginPage.module.css'

const PASSWORD_RULES = [
  { id: 'length',    label: 'At least 8 characters',          test: v => v.length >= 8 },
  { id: 'uppercase', label: 'One uppercase letter (A-Z)',      test: v => /[A-Z]/.test(v) },
  { id: 'number',    label: 'One number (0-9)',                test: v => /[0-9]/.test(v) },
  { id: 'special',   label: 'One special character (!@#$%^&*)', test: v => /[!@#$%^&*]/.test(v) },
]

export default function RegisterPage() {
  const navigate  = useNavigate()
  const { login } = useAuth()

  const [form, setForm]          = useState({
    username: '', email: '', password: '', confirm: ''
  })
  const [errors, setErrors]      = useState({})
  const [globalError, setGlobal] = useState('')
  const [loading, setLoading]    = useState(false)
  const [showPass, setShowPass]  = useState(false)
  const [passHasFocus, setPassHasFocus] = useState(false)

   const passChecks = PASSWORD_RULES.map(rule => ({
    ...rule,
    met: rule.test(form.password)
  }))

  const allRulesMet = passChecks.every(r => r.met)

  const validate = () => {
    const e = {}

    if (!form.username) {
      e.username = 'Username is required'
    } else if (form.username.length < 3) {
      e.username = 'Username must be at least 3 characters'
    } else if (!/^[a-zA-Z0-9_]+$/.test(form.username)) {
      e.username = 'Only letters, numbers, underscore allowed'
    }

    if (!form.email) {
      e.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      e.email = 'Enter a valid email'
    }

    if (!form.password) {
      e.password = 'Password is required'
    } else if (!allRulesMet) {
      e.password = 'Password does not meet all requirements'
    }

    if (!form.confirm) {
      e.confirm = 'Please confirm your password'
    } else if (form.password !== form.confirm) {
      e.confirm = 'Passwords do not match'
    }

    return e
  }

  const handleSubmit = async () => {
    setGlobal('')
    setErrors({})

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setLoading(true)
    try {
      await registerUser({
        username: form.username,
        email: form.email,
        password: form.password
      })
      const tokenData = await loginUser({ email: form.email, password: form.password })
      localStorage.setItem('access_token', tokenData.access_token)
      const userData = await getMe()
      login(tokenData.access_token, userData)
      navigate('/')
    } catch (err) {
      const msg = err.response?.data?.detail
      if (msg === 'Email already registered') {
        setErrors(e => ({ ...e, email: 'This email is already registered' }))
      } else if (msg === 'Username already taken') {
        setErrors(e => ({ ...e, username: 'This username is taken' }))
      } else {
        setGlobal('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>

        <div className={styles.logo}>
          <span className={styles.logoEmoji}>🌸</span>
          <h1 className={styles.logoTitle}>Smart Expense Tracker</h1>
          <p className={styles.logoSub}>create your account</p>
        </div>

        <div className={styles.form}>

          {globalError && (
            <div className={styles.globalError}>{globalError}</div>
          )}

          {/* Username */}
          <div className={styles.field}>
            <label className={styles.label}>username</label>
            <input
              type="text"
              placeholder="yourname"
              value={form.username}
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              className={`${styles.input} ${errors.username ? styles.inputError : ''}`}
            />
            {errors.username && <p className={styles.errorText}>{errors.username}</p>}
          </div>

          {/* Email */}
          <div className={styles.field}>
            <label className={styles.label}>email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className={`${styles.input} ${errors.email ? styles.inputError : ''}`}
            />
            {errors.email && <p className={styles.errorText}>{errors.email}</p>}
          </div>

          {/* Password */}
          <div className={styles.field}>
            <label className={styles.label}>password</label>
            <div className={styles.passwordWrapper}>
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="create a strong password"  
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                onFocus={() => setPassHasFocus(true)}   
                onBlur={() => setPassHasFocus(false)}   
                className={`${styles.input} ${errors.password ? styles.inputError : ''}`}
              />
              <button
                className={styles.passwordToggle}
                onClick={() => setShowPass(s => !s)}
                type="button"
              >
                {showPass ? 'hide' : 'show'}
              </button>
            </div>
            {errors.password && <p className={styles.errorText}>{errors.password}</p>}

            {/* ── Password strength checker ── */}
            {/* shows when input is focused OR password has some text */}
            {(passHasFocus || form.password.length > 0) && (
              <div className={styles.strengthBox}>
                {passChecks.map(rule => (
                  <div
                    key={rule.id}
                    className={`${styles.strengthItem} ${rule.met ? styles.met : ''}`}
                  >
                    <div className={styles.strengthDot}/>
                    {rule.label}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className={styles.field}>
            <label className={styles.label}>confirm password</label>
            <input
              type={showPass ? 'text' : 'password'}
              placeholder="repeat your password"
              value={form.confirm}
              onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
              className={`${styles.input} ${errors.confirm ? styles.inputError : ''}`}
            />
            {errors.confirm && <p className={styles.errorText}>{errors.confirm}</p>}
          </div>

          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'creating account...' : 'create account'}
          </button>

        </div>

        <div className={styles.footer}>
          already have an account?{' '}
          <button className={styles.link} onClick={() => navigate('/login')}>
            sign in
          </button>
        </div>

      </div>
    </div>
  )
}