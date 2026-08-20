<script setup>
import { ref, watch } from 'vue'
import api from '../services/api'
import Modal from './Modal.vue'

const props = defineProps({
  show: Boolean,
  locataire: Object,
  moisInfo: Object,
  moisLabel: String,
  loyerParDefaut: [Number, String],
  afficherCaution: Boolean,
})
const emit = defineEmits(['close', 'confirme'])

const montant = ref('')
const datePaiement = ref('')
const erreur = ref(null)

const cautionRecue = ref(false)
const cautionDateReception = ref('')

function aujourdHuiISO() {
  const d = new Date()
  return d.toISOString().split('T')[0]
}

watch(() => props.show, (val) => {
  if (val) {
    montant.value = props.loyerParDefaut || ''
    datePaiement.value = aujourdHuiISO()
    erreur.value = null
    cautionRecue.value = props.locataire?.caution_recue || false
    cautionDateReception.value = props.locataire?.caution_date_reception || aujourdHuiISO()
  }
})

async function confirmer() {
  erreur.value = null
  try {
    const moisFormate = `${props.moisInfo.annee}-${String(props.moisInfo.moisIndex + 1).padStart(2, '0')}-01`
    await api.post('paiements/', {
      locataire: props.locataire.id,
      mois: moisFormate,
      montant: montant.value,
      statut: 'paye',
      date_paiement: datePaiement.value,
    })

    if (props.afficherCaution && cautionRecue.value && !props.locataire.caution_recue) {
      await api.patch(`locataires/${props.locataire.id}/`, {
        caution_recue: true,
        caution_date_reception: cautionDateReception.value,
      })
    }

    emit('confirme')
  } catch (err) {
    erreur.value = "Erreur lors de l'enregistrement du paiement."
  }
}
</script>

<template>
  <Modal :show="show" :title="`Marquer ${moisLabel} comme payé`" @close="emit('close')">
    <p class="modal-sub">Locataire : <strong>{{ locataire?.nom }}</strong></p>

    <label class="field">Montant reçu (€)
      <input v-model="montant" type="number" step="0.01" required />
    </label>
    <label class="field">Date de réception du paiement
      <input v-model="datePaiement" type="date" required />
    </label>

    <div v-if="afficherCaution && locataire?.caution_multiplicateur > 0 && !locataire?.caution_recue" class="caution-block">
      <label class="checkbox-label">
        <span>Caution reçue également</span>
        <input v-model="cautionRecue" type="checkbox" class="checkbox-large" />
      </label>
      <label v-if="cautionRecue" class="field">Date de réception de la caution
        <input v-model="cautionDateReception" type="date" />
      </label>
    </div>

    <button class="btn-confirm" @click="confirmer">Confirmer le paiement</button>
    <p v-if="erreur" class="error-text">{{ erreur }}</p>
  </Modal>
</template>

<style scoped>
.modal-sub { margin: 0 0 16px; font-size: 14px; color: var(--text-muted); }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; margin-bottom: 14px; }
.caution-block { display: flex; flex-direction: column; gap: 10px; padding: 12px; background: var(--bg); border-radius: 8px; margin-bottom: 14px; }
.checkbox-label { flex-direction: row !important; justify-content: flex-start; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; color: var(--text); font-weight: 500; }
.checkbox-large { width: 20px; height: 20px; accent-color: var(--primary); cursor: pointer; }
.btn-confirm { width: 100%; background: var(--primary); color: white; padding: 10px; border-radius: 8px; font-weight: 600; border: none; }
.error-text { color: var(--danger); font-size: 13px; margin: 8px 0 0; }
</style>