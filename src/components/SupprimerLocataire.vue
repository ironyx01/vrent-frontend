<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const emit = defineEmits(['locataire-supprime'])

const locataires = ref([])
const biens = ref([])
const chargement = ref(true)
const erreur = ref(null)

function adresseBien(bienId) {
  const bien = biens.value.find(b => b.id === bienId)
  if (!bien) return ''
  const infos = bien.informations_supplementaires ? ` (${bien.informations_supplementaires})` : ''
  return `${bien.adresse}, ${bien.ville}${infos}`
}

async function charger() {
  chargement.value = true
  try {
    const [resLocataires, resBiens] = await Promise.all([
      api.get('locataires/'),
      api.get('biens/'),
    ])
    locataires.value = resLocataires.data
    biens.value = resBiens.data
  } catch (err) {
    erreur.value = "Impossible de charger les locataires."
  } finally {
    chargement.value = false
  }
}

onMounted(charger)

async function supprimer(id) {
  if (!confirm('Supprimer ce locataire ?')) return
  try {
    await api.delete(`locataires/${id}/`)
    locataires.value = locataires.value.filter(l => l.id !== id)
    emit('locataire-supprime')
  } catch (err) {
    erreur.value = "Erreur lors de la suppression."
  }
}
</script>

<template>
  <div class="delete-list">
    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur" class="error-text">{{ erreur }}</p>
    <p v-else-if="locataires.length === 0" class="empty-text">Aucun locataire enregistré.</p>

    <div v-else v-for="locataire in locataires" :key="locataire.id" class="delete-row">
      <div>
        <strong>{{ locataire.nom }}</strong>
        <div class="delete-row-sub">{{ adresseBien(locataire.bien) }}</div>
      </div>
      <button class="btn-delete" @click="supprimer(locataire.id)">Supprimer</button>
    </div>
  </div>
</template>

<style scoped>
.delete-list { display: flex; flex-direction: column; gap: 8px; }
.delete-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.delete-row-sub { font-size: 12px; color: var(--text-muted); }
.btn-delete {
  background: rgba(231, 76, 60, 0.1);
  color: var(--danger);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}
.btn-delete:hover { background: var(--danger); color: white; opacity: 1; }
.empty-text, .error-text { color: var(--text-muted); font-size: 13px; text-align: center; padding: 16px 0; }
.error-text { color: var(--danger); }
</style>