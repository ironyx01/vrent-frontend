<script setup>
import { ref } from 'vue'
import api from '../services/api'

const props = defineProps({
  bienId: { type: Number, required: true },
})

const emit = defineEmits(['locataire-ajoute'])

const nom = ref('')
const dateEntree = ref('')
const erreur = ref(null)

async function handleSubmit() {
  erreur.value = null
  try {
    await api.post('locataires/', {
      bien: props.bienId,
      nom: nom.value,
      date_entree: dateEntree.value,
    })
    nom.value = ''
    dateEntree.value = ''
    emit('locataire-ajoute')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout du locataire."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <input v-model="nom" type="text" placeholder="Nom du locataire" required />
    <input v-model="dateEntree" type="date" required />
    <button type="submit">Ajouter le locataire</button>
    <p v-if="erreur">{{ erreur }}</p>
  </form>
</template>