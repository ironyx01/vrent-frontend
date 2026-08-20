<script setup>
import { ref, onMounted } from 'vue'
import api from '../services/api'

const emit = defineEmits(['locataire-ajoute'])

const biens = ref([])
const bienId = ref('')
const nom = ref('')
const dateEntree = ref('')
const email = ref('')
const telephone = ref('')
const garantNom = ref('')
const garantEmail = ref('')
const garantTelephone = ref('')
const erreur = ref(null)
const visale = ref(false)
const numeroVisale = ref('')
const cautionMultiplicateur = ref(0)

async function chargerBiens() {
  try {
    const response = await api.get('biens/')
    biens.value = response.data
  } catch (err) {
    erreur.value = "Impossible de charger la liste des biens."
  }
}

onMounted(chargerBiens)

async function handleSubmit() {
  erreur.value = null
  try {
    await api.post('locataires/', {
      bien: bienId.value,
      nom: nom.value,
      date_entree: dateEntree.value,
      email: email.value,
      telephone: telephone.value,
      garant_nom: garantNom.value,
      garant_email: garantEmail.value,
      garant_telephone: garantTelephone.value,
      visale: visale.value,
      numero_visale: numeroVisale.value,
      caution_multiplicateur: cautionMultiplicateur.value,
    })
    nom.value = ''
    dateEntree.value = ''
    email.value = ''
    telephone.value = ''
    garantNom.value = ''
    garantEmail.value = ''
    garantTelephone.value = ''
    bienId.value = ''
    visale.value = false
    numeroVisale.value = ''
    cautionMultiplicateur.value = 0
    emit('locataire-ajoute')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout du locataire."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="form-stack">
    <label>
      Bien
      <select v-model="bienId" required>
        <option value="" disabled>Sélectionner un bien</option>
        <option v-for="bien in biens" :key="bien.id" :value="bien.id">
          {{ bien.adresse }}, {{ bien.ville }}<template v-if="bien.informations_supplementaires"> ({{ bien.informations_supplementaires }})</template>
        </option>
      </select>
    </label>

    <label>Nom du locataire
      <input v-model="nom" type="text" required />
    </label>
    <label>Caution demandée
      <select v-model.number="cautionMultiplicateur">
        <option :value="0">Aucune</option>
        <option :value="1">1 mois de loyer</option>
        <option :value="2">2 mois de loyer</option>
      </select>
    </label>
    <label>Date d'arrivée
      <input v-model="dateEntree" type="date" required />
    </label>
    <label>Email
      <input v-model="email" type="email" />
    </label>
    <label>Téléphone
      <input v-model="telephone" type="tel" />
    </label>

    <fieldset>
      <legend>Garant</legend>
      <label>Nom du garant
        <input v-model="garantNom" type="text" />
      </label>
      <label>Email du garant
        <input v-model="garantEmail" type="email" />
      </label>
      <label>Téléphone du garant
        <input v-model="garantTelephone" type="tel" />
      </label>
      <label class="checkbox-label">
        <span>Visale</span>
        <input v-model="visale" type="checkbox" class="checkbox-large" />
      </label>
      <label v-if="visale" class="hint-text">
        <span>Numéro Visale</span>
        <input v-model="numeroVisale" type="text" />
      </label>
    </fieldset>

    <button type="submit" class="btn-primary">Ajouter le locataire</button>
    <p v-if="erreur" class="error-text">{{ erreur }}</p>
  </form>
</template>

<style scoped>
.form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 360px; margin: 0 auto; }
.form-stack label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.form-stack fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 14px; }
.form-stack legend { padding: 0 6px; font-size: 13px; font-weight: 600; color: var(--text-muted); }
.btn-primary { background: var(--primary); color: white; padding: 10px; border-radius: 8px; font-weight: 600; margin-top: 4px; border: none; }
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
.checkbox-label {
  flex-direction: row !important;
  justify-content: flex-start;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
  color: var(--text);
  font-weight: 500;
}
.checkbox-large {
  width: 20px;
  height: 20px;
  accent-color: var(--primary);
  cursor: pointer;
}
.checkbox-label input { width: auto; }
.hint-text { font-size: 11px; color: var(--text-muted); font-weight: 400; font-style: italic; }
</style>