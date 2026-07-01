import api from './axios'

export const registerUser = async (data) => {
  const response = await api.post('/auth/register', data)
  return response.data
}



export const loginUser = async (data) => {
  // backend uses OAuth2PasswordRequestForm → needs form-urlencoded, not JSON
  const formData = new URLSearchParams()
  formData.append('username', data.email)   // OAuth2 calls it username even though it's email
  formData.append('password', data.password)

  const response = await api.post('/auth/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  })
  return response.data
}

export const getMe = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

