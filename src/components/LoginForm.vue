<script setup>
import { ref } from 'vue'
import { login } from '../services/auth'

const username = ref('')
const password = ref('')
const erreur = ref(null)

async function handleSubmit() {
  erreur.value = null
  try {
    await login(username.value, password.value)
  } catch (err) {
    erreur.value = "Identifiants incorrects."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <div>
      <label>Nom d'utilisateur</label>
      <input v-model="username" type="text" required />
    </div>
    <div>
      <label>Mot de passe</label>
      <input v-model="password" type="password" required />
    </div>
    <button type="submit">Se connecter</button>
    <p v-if="erreur">{{ erreur }}</p>
  </form>
</template>