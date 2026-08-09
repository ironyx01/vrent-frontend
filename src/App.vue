<script setup>
import { ref } from 'vue'
import { token, logout } from './services/auth'
import LoginForm from './components/LoginForm.vue'
import BiensList from './components/BiensList.vue'
import AjouterBien from './components/AjouterBien.vue'

const biensListRef = ref(null)

function onBienAjoute() {
  biensListRef.value.chargerBiens() // rafraîchit la liste après ajout
}
</script>

<template>
  <main>
    <h1>Vrent</h1>

    <LoginForm v-if="!token" />

    <div v-else>
      <button @click="logout">Se déconnecter</button>
      <AjouterBien @bien-ajoute="onBienAjoute" />
      <BiensList ref="biensListRef" />
    </div>
  </main>
</template>