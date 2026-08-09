<script setup>
import { ref } from 'vue'
import api from '../services/api'

const props = defineProps({
  locataireId: { type: Number, required: true },
})

const emit = defineEmits(['paiement-ajoute'])

const mois = ref('')
const montant = ref('')
const statut = ref('paye')
const erreur = ref(null)

async function handleSubmit() {
  erreur.value = null
  try {
    await api.post('paiements/', {
      locataire: props.locataireId,
      mois: mois.value,
      montant: montant.value,
      statut: statut.value,
    })
    mois.value = ''
    montant.value = ''
    statut.value = 'paye'
    emit('paiement-ajoute')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout du paiement (vérifie qu'il n'existe pas déjà pour ce mois)."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <input v-model="mois" type="date" required title="Utilise le 1er jour du mois, ex: 2026-08-01" />
    <input v-model="montant" type="number" step="0.01" placeholder="Montant (€)" required />
    <select v-model="statut">
      <option value="paye">Payé</option>
      <option value="retard">En retard</option>
      <option value="partiel">Partiel</option>
    </select>
    <button type="submit">Ajouter le paiement</button>
    <p v-if="erreur">{{ erreur }}</p>
  </form>
</template>