<script setup>
import { ref, onMounted, watch } from 'vue'
import api from '../services/api'
import AjouterPaiement from './AjouterPaiement.vue'
import PaiementsList from './PaiementsList.vue'

const props = defineProps({
  bienId: { type: Number, required: true },
})

const locataires = ref([])
const chargement = ref(true)
const erreur = ref(null)

async function chargerLocataires() {
  chargement.value = true
  try {
    const response = await api.get('locataires/')
    // on filtre côté frontend pour ne garder que ceux de ce bien
    locataires.value = response.data.filter(l => l.bien === props.bienId)
  } catch (err) {
    erreur.value = "Impossible de charger les locataires."
  } finally {
    chargement.value = false
  }
}

async function supprimerLocataire(id) {
  if (!confirm('Supprimer ce locataire ?')) return
  try {
    await api.delete(`locataires/${id}/`)
    locataires.value = locataires.value.filter(l => l.id !== id)
  } catch (err) {
    erreur.value = "Erreur lors de la suppression."
  }
}

onMounted(chargerLocataires)

// recharge automatiquement si on change de bien affiché
watch(() => props.bienId, chargerLocataires)

defineExpose({ chargerLocataires })
</script>

<template>
  <div>
    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur">{{ erreur }}</p>
    <p v-else-if="locataires.length === 0">Aucun locataire pour ce bien.</p>

    <div v-else v-for="locataire in locataires" :key="locataire.id" style="margin-left: 16px; border-left: 2px solid #ddd; padding-left: 12px; margin-top: 8px;">
      <strong>{{ locataire.nom }}</strong> — entré le {{ locataire.date_entree }}

      <div v-if="locataire.email || locataire.telephone">
        Contact : {{ locataire.email }} {{ locataire.telephone }}
      </div>
      <div v-if="locataire.garant_nom">
        Garant : {{ locataire.garant_nom }} — {{ locataire.garant_email }} {{ locataire.garant_telephone }}
      </div>

      <button @click="supprimerLocataire(locataire.id)">Supprimer le locataire</button>

      <h5>Paiements</h5>
      <AjouterPaiement :locataire-id="locataire.id" />
      <PaiementsList :locataire-id="locataire.id" />
    </div>
  </div>
</template>