<script setup>
import { ref, watch } from 'vue'
import api from '../services/api'
import Modal from './Modal.vue'

const props = defineProps({
  show: Boolean,
  locataire: Object,
})
const emit = defineEmits(['close', 'modifie'])

const nom = ref('')
const dateEntree = ref('')
const email = ref('')
const telephone = ref('')
const garantNom = ref('')
const garantEmail = ref('')
const garantTelephone = ref('')
const erreur = ref(null)
const modifiable = ref(false)
const visale = ref(false)
const numeroVisale = ref('')
const cautionMultiplicateur = ref(0)
const cautionRecue = ref(false)
const cautionDateReception = ref('')

watch(() => props.locataire, (l) => {
  if (l) {
    nom.value = l.nom
    dateEntree.value = l.date_entree
    email.value = l.email
    telephone.value = l.telephone
    garantNom.value = l.garant_nom
    garantEmail.value = l.garant_email
    garantTelephone.value = l.garant_telephone
    visale.value = l.visale
    numeroVisale.value = l.numero_visale
    cautionMultiplicateur.value = l.caution_multiplicateur
    cautionRecue.value = l.caution_recue
    cautionDateReception.value = l.caution_date_reception || ''
  }
}, { immediate: true })

watch(() => props.show, (val) => {
  if (val) {
    modifiable.value = false
    erreur.value = null
  }
})

async function enregistrer() {
  erreur.value = null
  try {
    await api.patch(`locataires/${props.locataire.id}/`, {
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
      caution_recue: cautionRecue.value,
      caution_date_reception: cautionRecue.value ? cautionDateReception.value : null,
    })
    emit('modifie')
  } catch (err) {
    erreur.value = "Erreur lors de la modification du locataire."
  }
}
</script>

<template>
  <Modal :show="show" title="Informations du locataire" @close="emit('close')">
    <form @submit.prevent="modifiable ? enregistrer() : (modifiable = true)" class="form-stack">
      <label>Nom du locataire
        <input v-model="nom" type="text" required :disabled="!modifiable" />
      </label>
      <label>Date d'arrivée
        <input v-model="dateEntree" type="date" required :disabled="!modifiable" />
      </label>
      <label>Caution demandée
        <select v-model.number="cautionMultiplicateur" :disabled="!modifiable">
          <option :value="0">Aucune</option>
          <option :value="1">1 mois de loyer</option>
          <option :value="2">2 mois de loyer</option>
        </select>
      </label>
      <div v-if="cautionMultiplicateur > 0" class="caution-section">
        <label class="checkbox-label">
          <span>Caution reçue</span>
          <input v-model="cautionRecue" type="checkbox" class="checkbox-large" :disabled="!modifiable" />
        </label>
        <label v-if="cautionRecue">Date de réception
          <input v-model="cautionDateReception" type="date" :disabled="!modifiable" />
        </label>
      </div>
      <label>Email
        <input v-model="email" type="email" :disabled="!modifiable" />
      </label>
      <label>Téléphone
        <input v-model="telephone" type="tel" :disabled="!modifiable" />
      </label>

      <fieldset>
        <legend>Garant</legend>

        <div v-if="!modifiable && visale" class="visale-info">
            <p>Ce locataire utilise le garant Visale avec le numéro de Visa : <strong>{{ numeroVisale || 'non renseigné' }}</strong></p>
            <a href="https://www.visale.fr/" target="_blank" rel="noopener">https://www.visale.fr/</a>
        </div>

        <template v-else>
            <label>Nom du garant
            <input v-model="garantNom" type="text" :disabled="!modifiable" />
            </label>
            <label>Email du garant
            <input v-model="garantEmail" type="email" :disabled="!modifiable" />
            </label>
            <label>Téléphone du garant
            <input v-model="garantTelephone" type="tel" :disabled="!modifiable" />
            </label>
            <label class="checkbox-label">
            <span>Visale</span>
            <input v-model="visale" type="checkbox" class="checkbox-large" :disabled="!modifiable" />
            </label>
            <label v-if="visale" class="hint-text">
            <span>Numéro Visale</span>
            <input v-model="numeroVisale" type="text" :disabled="!modifiable" />
            </label>
        </template>
      </fieldset>

      <button v-if="!modifiable" type="submit" class="btn-secondary">Modifier</button>
      <button v-else type="submit" class="btn-primary">Enregistrer les modifications</button>

      <p v-if="erreur" class="error-text">{{ erreur }}</p>
    </form>
  </Modal>
</template>

<style scoped>
.form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 360px; margin: 0 auto; }
.form-stack label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.form-stack fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 14px; }
.form-stack legend { padding: 0 6px; font-size: 13px; font-weight: 600; color: var(--text-muted); }
input:disabled { background: var(--bg); color: var(--text-muted); cursor: default; }
.btn-primary {
  background: var(--primary);
  color: white;
  padding: 10px;
  border-radius: 8px;
  font-weight: 600;
  margin-top: 4px;
  border: none;
  transition: background 0.2s, transform 0.15s;
}
.btn-primary:hover {
  background: var(--primary-dark);
  opacity: 1;
  transform: translateY(-1px);
}
.btn-secondary {
  background: var(--card);
  color: var(--text);
  border: 1px solid var(--border);
  padding: 10px;
  border-radius: 8px;
  font-weight: 600;
  margin-top: 4px;
  transition: background 0.2s, border-color 0.2s;
}
.btn-secondary:hover {
  background: var(--border);
  opacity: 1;
}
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
.visale-info { font-size: 14px; color: var(--text); }
.visale-info p { margin: 0 0 8px; }
.visale-info a { color: var(--primary); font-weight: 500; }
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
.caution-section { display: flex; flex-direction: column; gap: 10px; padding: 10px; background: var(--bg); border-radius: 8px; }
.hint-text { font-size: 13px; color: var(--text-muted); font-weight: 500; }
</style>