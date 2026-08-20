<script setup>
import { ref, onMounted } from 'vue'
import { token, username, isAdmin, logout } from './services/auth'
import LoginForm from './components/LoginForm.vue'
import BiensList from './components/BiensList.vue'
import GestionBien from './components/GestionBien.vue'
import GestionLocataire from './components/GestionLocataire.vue'
import TabNav from './components/TabNav.vue'
import Modal from './components/Modal.vue'
import ParametresPanel from './components/ParametresPanel.vue'
import EncaisserPaiement from './components/EncaisserPaiement.vue'
import GenerationDocument from './components/GenerationDocument.vue'

const biensListRef = ref(null)
const isDark = ref(false)

const showBienModal = ref(false)
const showLocataireModal = ref(false)
const showEncaisserModal = ref(false)
const showParametresModal = ref(false)
const showDocumentsPanel = ref(false)

function toggleTheme() {
  isDark.value = !isDark.value
  document.documentElement.setAttribute('data-theme', isDark.value ? 'dark' : 'light')
  localStorage.setItem('vrent-theme', isDark.value ? 'dark' : 'light')
}

onMounted(() => {
  const saved = localStorage.getItem('vrent-theme')
  if (saved === 'dark') {
    isDark.value = true
    document.documentElement.setAttribute('data-theme', 'dark')
  }
})

function onChangement() {
  biensListRef.value.chargerBiens()
}
</script>

<template>
  <header class="app-header">
    <div class="logo">VRENT</div>
    <div class="header-actions">
      <label class="theme-switch">
        <input type="checkbox" :checked="isDark" @change="toggleTheme" />
        <span class="theme-switch-track">
          <span class="theme-switch-icon">{{ isDark ? '🌙' : '☀️' }}</span>
        </span>
      </label>

      <template v-if="token">
        <span class="username">{{ username }}</span>
        <button class="btn-logout" @click="logout" aria-label="Se déconnecter" title="Se déconnecter">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 3v9" stroke-linecap="round" />
            <path d="M18.4 6.6a8 8 0 1 1-12.8 0" stroke-linecap="round" />
          </svg>
        </button>
      </template>
    </div>
  </header>

  <LoginForm v-if="!token" />

  <template v-else>
    <TabNav
      :is-admin="isAdmin"
      @open-biens="showBienModal = true"
      @open-locataire="showLocataireModal = true"
      @open-encaisser="showEncaisserModal = true"
      @open-documents="showDocumentsPanel = !showDocumentsPanel"
      :documents-actif="showDocumentsPanel"
      @open-parametres="showParametresModal = true"
    >
      <template #documents-dropdown>
        <div v-if="showDocumentsPanel" class="documents-dropdown">
          <GenerationDocument />
        </div>
      </template>
    </TabNav>

    <main>
      <BiensList ref="biensListRef" />
    </main>

    <Modal :show="showBienModal" title="Gérer les biens" @close="showBienModal = false">
      <GestionBien @changement="onChangement" />
    </Modal>

    <Modal :show="showLocataireModal" title="Gérer les locataires" @close="showLocataireModal = false">
      <GestionLocataire @changement="onChangement" />
    </Modal>

    <Modal :show="showEncaisserModal" title="Encaisser un paiement" @close="showEncaisserModal = false">
      <EncaisserPaiement @encaisse="onChangement" />
    </Modal>

    <Modal :show="showParametresModal" title="Paramètres" @close="showParametresModal = false">
      <ParametresPanel />
    </Modal>
  </template>
</template>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 0;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--border);
}
.logo {
  font-family: 'Righteous', cursive;
  font-size: 32px;
  color: var(--primary);
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}
.username {
  font-weight: 500;
  color: var(--text);
}
.theme-switch {
  display: inline-flex;
  cursor: pointer;
}
.theme-switch input {
  display: none;
}
.theme-switch-track {
  width: 52px;
  height: 28px;
  background: var(--border);
  border-radius: 999px;
  display: flex;
  align-items: center;
  padding: 3px;
  transition: background 0.3s;
}
.theme-switch input:checked + .theme-switch-track {
  background: var(--primary);
  justify-content: flex-end;
}
.theme-switch-icon {
  width: 22px;
  height: 22px;
  background: var(--card);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  box-shadow: 0 1px 3px var(--shadow);
}
.btn-logout {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(231, 76, 60, 0.1);
  color: var(--danger);
  padding: 0;
}
.btn-logout:hover {
  background: var(--danger);
  color: white;
  opacity: 1;
}
.documents-dropdown {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  z-index: 50;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px;
  margin-top: 8px;
  box-shadow: 0 16px 40px var(--shadow);
  width: 300px;
  max-width: 90vw;
}
</style>