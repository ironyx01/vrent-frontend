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
  <form @submit.prevent="handleSubmit">
    <h3>Ajouter un bien</h3>
    <div>
      <label>Adresse</label>
      <input v-model="adresse" type="text" required />
    </div>
    <div>
      <label>Code postal</label>
      <input v-model="codePostal" type="text" required />
    </div>
    <div>
      <label>Ville</label>
      <input v-model="ville" type="text" required />
    </div>
    <div>
      <label>Informations supplémentaires</label>
      <textarea v-model="informationsSupplementaires"></textarea>
    </div>
    <div>
      <label>Loyer mensuel (€)</label>
      <input v-model="loyerMensuel" type="number" step="0.01" required />
    </div>
    <button type="submit">Ajouter</button>
    <p v-if="erreur">{{ erreur }}</p>
  </form>
</template>