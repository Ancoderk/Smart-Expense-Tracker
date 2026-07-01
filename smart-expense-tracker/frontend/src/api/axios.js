import axios from 'axios'

// ONE central axios instance for entire app
const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 10000,  // fail after 10s — prevents infinite loading
})

// ── REQUEST INTERCEPTOR ──────────────────────────────────
// runs BEFORE every request leaves the browser
// grabs token from storage and tapes it to the request header
// without this, every protected route returns 401
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ── RESPONSE INTERCEPTOR ─────────────────────────────────
// runs AFTER every response comes back
// catches 401 (token expired/invalid) globally
// logs user out automatically instead of showing broken UI
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // token expired → clear everything → force re-login
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api