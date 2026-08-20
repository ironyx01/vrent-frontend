import { ref } from 'vue'
import api from './api'

export const token = ref(localStorage.getItem('token') || null)
export const username = ref(localStorage.getItem('username') || null)
export const isAdmin = ref(localStorage.getItem('isAdmin') === 'true')

export async function login(user, password) {
  const response = await api.post('login/', { username: user, password })
  token.value = response.data.token
  username.value = response.data.username
  isAdmin.value = response.data.is_staff
  localStorage.setItem('token', token.value)
  localStorage.setItem('username', response.data.username)
  localStorage.setItem('isAdmin', response.data.is_staff)
}

export function logout() {
  token.value = null
  username.value = null
  isAdmin.value = false
  localStorage.removeItem('token')
  localStorage.removeItem('username')
  localStorage.removeItem('isAdmin')
}