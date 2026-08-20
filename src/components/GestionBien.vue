<script setup>
import { ref } from 'vue'
import AjouterBien from './AjouterBien.vue'
import SupprimerBien from './SupprimerBien.vue'

const emit = defineEmits(['changement'])
const ongletActif = ref('creer')
</script>

<template>
  <div class="sub-tabs">
    <button :class="['sub-tab', { active: ongletActif === 'creer' }]" @click="ongletActif = 'creer'">Créer</button>
    <button :class="['sub-tab', { active: ongletActif === 'supprimer' }]" @click="ongletActif = 'supprimer'">Supprimer</button>
  </div>

  <AjouterBien v-if="ongletActif === 'creer'" @bien-ajoute="emit('changement')" />
  <SupprimerBien v-else @bien-supprime="emit('changement')" />
</template>

<style scoped>
.sub-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--border);
}
.sub-tab {
  background: transparent;
  color: var(--text-muted);
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 0;
  border-bottom: 2px solid transparent;
}
.sub-tab:hover { opacity: 1; color: var(--text); }
.sub-tab.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
}
</style>