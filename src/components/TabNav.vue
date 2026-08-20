<script setup>
defineProps({
  isAdmin: Boolean,
  documentsActif: Boolean,
})
const emit = defineEmits(['open-biens', 'open-locataire', 'open-encaisser', 'open-documents', 'open-parametres'])
</script>

<template>
  <nav class="tab-nav">
    <button class="tab" @click="emit('open-biens')">Locations / Biens</button>
    <button class="tab" @click="emit('open-locataire')">Locataire</button>
    <button class="tab" @click="emit('open-encaisser')">Encaisser</button>

    <div class="tab-with-dropdown">
      <button :class="['tab', { 'tab-actif': documentsActif }]" @click="emit('open-documents')">Génération de document</button>
      <slot name="documents-dropdown" />
    </div>

    <button v-if="isAdmin" class="tab tab-settings" @click="emit('open-parametres')">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
      </svg>
      Paramètres
    </button>
  </nav>
</template>

<style scoped>
.tab-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--border);
}
.tab {
  background: transparent;
  color: var(--text-muted);
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 500;
  font-size: 14px;
}
.tab:hover {
  background: var(--border);
  opacity: 1;
  color: var(--text);
}
.tab-actif {
  background: rgba(46, 204, 113, 0.12);
  color: var(--primary);
}
.tab-settings {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}
.tab-with-dropdown {
  position: relative;
}
</style>