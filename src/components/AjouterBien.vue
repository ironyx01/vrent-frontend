<script setup>
import { ref } from 'vue'
import api from '../services/api'

const emit = defineEmits(['bien-ajoute'])

const adresse = ref('')
const codePostal = ref('')
const ville = ref('')
const informationsSupplementaires = ref('')
const loyerMensuel = ref('')
const erreur = ref(null)

async function handleSubmit() {
  erreur.value = null
  try {
    await api.post('biens/', {
      adresse: adresse.value,
      code_postal: codePostal.value,
      ville: ville.value,
      informations_supplementaires: informationsSupplementaires.value,
      loyer_mensuel: loyerMensuel.value,
    })
    adresse.value = ''
    codePostal.value = ''
    ville.value = ''
    informationsSupplementaires.value = ''
    loyerMensuel.value = ''
    emit('bien-ajoute')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout du bien."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="form-stack">
    <label>Adresse
      <input v-model="adresse" type="text" required />
    </label>
    <label>Code postal
      <input v-model="codePostal" type="text" required />
    </label>
    <label>Ville
      <input v-model="ville" type="text" required />
    </label>
    <label>Loyer mensuel (€)
      <input v-model="loyerMensuel" type="number" step="0.01" required />
    </label>
    <label>Informations supplémentaires
      <textarea v-model="informationsSupplementaires" class="fixed-textarea"></textarea>
    </label>

    <button type="submit" class="btn-primary">Ajouter le bien</button>
    <p v-if="erreur" class="error-text">{{ erreur }}</p>
  </form>
</template>

<style scoped>
.form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 360px; margin: 0 auto; }
.form-stack label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.fixed-textarea {
  height: 90px;
  resize: none;
  overflow-y: auto;
}
.btn-primary { background: var(--primary); color: white; padding: 10px; border-radius: 8px; font-weight: 600; margin-top: 4px; border: none; }
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
</style>