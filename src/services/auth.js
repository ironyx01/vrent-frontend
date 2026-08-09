import { ref } from 'vue'
import api from './api'

export const token = ref(localStorage.getItem('token') || null)

export async function login(username, password) {
  const response = await api.post('login/', { username, password })
  token.value = response.data.token
  localStorage.setItem('token', token.value)
}

export function logout() {
  token.value = null
  localStorage.removeItem('token')
}