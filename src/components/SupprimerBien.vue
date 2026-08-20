<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const emit = defineEmits(['bien-supprime'])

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

onMounted(chargerBiens)

async function supprimer(id) {
  if (!confirm('Supprimer ce bien ? Cette action est irréversible.')) return
  try {
    await api.delete(`biens/${id}/`)
    biens.value = biens.value.filter(b => b.id !== id)
    emit('bien-supprime')
  } catch (err) {
    erreur.value = "Erreur lors de la suppression."
  }
}
</script>

<template>
  <div class="delete-list">
    <p v-if="chargement">Chargement...</p>
    <p v-else-if="erreur" class="error-text">{{ erreur }}</p>
    <p v-else-if="biens.length === 0" class="empty-text">Aucun bien enregistré.</p>

    <div v-else v-for="bien in biens" :key="bien.id" class="delete-row">
      <div>
        <strong>{{ bien.adresse }}</strong>
        <div class="delete-row-sub">
          {{ bien.code_postal }} {{ bien.ville }}
          <template v-if="bien.informations_supplementaires"> ({{ bien.informations_supplementaires }})</template>
        </div>
      </div>
      <button class="btn-delete" @click="supprimer(bien.id)">Supprimer</button>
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