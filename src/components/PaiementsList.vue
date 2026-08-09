<script setup>
import { ref, onMounted, watch } from 'vue'
import api from '../services/api'

const props = defineProps({
  locataireId: { type: Number, required: true },
})

const paiements = ref([])
const chargement = ref(true)
const erreur = ref(null)

const labelsStatut = {
  paye: 'Payé',
  retard: 'En retard',
  partiel: 'Partiel',
}

async function chargerPaiements() {
  chargement.value = true
  try {
    const response = await api.get('paiements/')
    paiements.value = response.data
      .filter(p => p.locataire === props.locataireId)
      .sort((a, b) => new Date(b.mois) - new Date(a.mois)) // plus récent en premier
  } catch (err) {
    erreur.value = "Impossible de charger les paiements."
  } finally {
    chargement.value = false
  }
}

async function supprimerPaiement(id) {
  if (!confirm('Supprimer ce paiement ?')) return
  try {
    await api.delete(`paiements/${id}/`)
    paiements.value = paiements.value.filter(p => p.id !== id)
  } catch (err) {
    erreur.value = "Erreur lors de la suppression."
  }
}

onMounted(chargerPaiements)
watch(() => props.locataireId, chargerPaiements)

defineExpose({ chargerPaiements })
</script>

<template>
  <div>
    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur">{{ erreur }}</p>
    <p v-else-if="paiements.length === 0">Aucun paiement enregistré.</p>

    <ul v-else>
      <li v-for="p in paiements" :key="p.id">
        {{ p.mois }} — {{ p.montant }} € — <strong>{{ labelsStatut[p.statut] }}</strong>
        <button @click="supprimerPaiement(p.id)">Supprimer</button>
      </li>
    </ul>
  </div>
</template>