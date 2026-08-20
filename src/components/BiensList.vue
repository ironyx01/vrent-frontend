<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'
import BienCard from './BienCard.vue'
import PaiementsTable from './PaiementsTable.vue'
import ModifierBienModal from './ModifierBienModal.vue'

const biens = ref([])
const chargement = ref(true)
const erreur = ref(null)

const showModifierBien = ref(false)
const bienSelectionne = ref(null)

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

onMounted(chargerBiens)

function ouvrirModifierBien(bien) {
  bienSelectionne.value = bien
  showModifierBien.value = true
}

function onBienModifie() {
  showModifierBien.value = false
  chargerBiens()
}

defineExpose({ chargerBiens })
</script>

<template>
  <div>
    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur" class="error-text">{{ erreur }}</p>
    <p v-else-if="biens.length === 0" class="empty-text">Aucun bien enregistré pour le moment.</p>

    <template v-else>
      <div class="cards-grid">
        <BienCard v-for="bien in biens" :key="bien.id" :bien="bien" @click="ouvrirModifierBien(bien)" />
      </div>

      <PaiementsTable :biens="biens" @changement="chargerBiens" />
    </template>

    <ModifierBienModal
      :show="showModifierBien"
      :bien="bienSelectionne"
      @close="showModifierBien = false"
      @modifie="onBienModifie"
    />
  </div>
</template>

<style scoped>
.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}
.empty-text, .error-text {
  color: var(--text-muted);
  text-align: center;
  padding: 40px 0;
}
.error-text { color: var(--danger); }
</style>