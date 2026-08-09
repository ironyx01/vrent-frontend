<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'
import AjouterLocataire from './AjouterLocataire.vue'
import LocatairesList from './LocatairesList.vue'

const biens = ref([])
const chargement = ref(true)
const erreur = ref(null)

async function chargerBiens() {
  chargement.value = true
  try {
    const response = await api.get('biens/')
    biens.value = response.data
  } catch (err) {
    erreur.value = "Impossible de charger les biens."
  } finally {
    chargement.value = false
  }
}

async function supprimerBien(id) {
  if (!confirm('Supprimer ce bien ? Cette action est irréversible.')) return
  try {
    await api.delete(`biens/${id}/`)
    biens.value = biens.value.filter(b => b.id !== id)
  } catch (err) {
    erreur.value = "Erreur lors de la suppression."
  }
}

onMounted(chargerBiens)

defineExpose({ chargerBiens })
</script>

<template>
  <div>
    <h2>Mes biens</h2>

    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur">{{ erreur }}</p>
    <p v-else-if="biens.length === 0">Aucun bien enregistré pour le moment.</p>

    <div v-else v-for="bien in biens" :key="bien.id" style="border: 1px solid #ccc; margin: 12px 0; padding: 12px;">
      <strong>{{ bien.adresse }}, {{ bien.code_postal }} {{ bien.ville }}</strong> — {{ bien.loyer_mensuel }} €/mois
      <p v-if="bien.informations_supplementaires">{{ bien.informations_supplementaires }}</p>
      <button @click="supprimerBien(bien.id)">Supprimer le bien</button>

      <h4>Locataires</h4>
      <AjouterLocataire :bien-id="bien.id" />
      <LocatairesList :bien-id="bien.id" />
    </div>
  </div>
</template>