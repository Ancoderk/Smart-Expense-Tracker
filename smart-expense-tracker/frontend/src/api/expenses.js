import axios from 'axios'
import api from './axios' 



export const getExpensesByDate = async (date) => {
  const response = await api.get('/expenses/', {
    params: { selected_date: date }
  })
  return response.data
}

export const createExpense = async (expense) => {
  const response = await api.post('/expenses/', expense)
  return response.data
}