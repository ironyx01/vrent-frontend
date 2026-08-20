<script setup>
const props = defineProps({
  show: Boolean,
  locataire: Object,
  paiement: Object,
  resteAPayer: { type: Number, default: null },
})
const emit = defineEmits(['close', 'annule'])

function formatDate(dateStr) {
  if (!dateStr) return 'Non renseignée'
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

function formatMontant(montant) {
  return parseFloat(montant).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
}

function annuler() {
  if (!confirm('Annuler ce paiement ? Le mois redeviendra impayé.')) return
  emit('annule', props.paiement.id)
}

function labelStatut(statut) {
  return statut === 'partiel' ? 'Paiement partiel' : 'Paiement complet'
}
</script>

<template>
  <div v-if="show" class="modal-overlay" @click.self="emit('close')">
    <div class="modal-box">
      <div class="modal-header">
        <h3>Détail du paiement</h3>
        <button class="modal-close" @click="emit('close')" aria-label="Fermer">✕</button>
      </div>
      <div class="modal-body">
        <p class="modal-sub">Locataire : <strong>{{ locataire?.nom }}</strong></p>
        <div class="detail-row">
            <span class="detail-label">Type</span>
            <span class="detail-value">{{ labelStatut(paiement?.statut) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Montant</span>
          <span class="detail-value">{{ formatMontant(paiement?.montant) }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Date de paiement</span>
          <span class="detail-value">{{ formatDate(paiement?.date_paiement) }}</span>
        </div>
        <div v-if="resteAPayer !== null" class="detail-row">
            <span class="detail-label">Reste à payer</span>
            <span class="detail-value reste">{{ formatMontant(resteAPayer) }}</span>
        </div>
        <button class="btn-cancel" @click="annuler">Annuler ce paiement</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.5);
  display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px;
}
.modal-box {
  background: var(--card); border-radius: 12px; width: 100%; max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}
.modal-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 20px 24px; border-bottom: 1px solid var(--border);
}
.modal-header h3 { margin: 0; }
.modal-close {
  background: transparent; border: none; font-size: 18px; color: var(--text-muted);
  padding: 4px 8px; border-radius: 6px;
}
.modal-close:hover { background: var(--border); opacity: 1; }
.modal-body { padding: 24px; }
.modal-sub { margin: 0 0 16px; font-size: 14px; color: var(--text-muted); }
.detail-row {
  display: flex; justify-content: space-between; padding: 10px 0;
  border-bottom: 1px solid var(--border);
}
.detail-label { color: var(--text-muted); font-size: 13px; }
.detail-value { font-weight: 600; }
.detail-value.reste { color: var(--danger); }
.btn-cancel {
  width: 100%; margin-top: 20px; background: rgba(231, 76, 60, 0.1);
  color: var(--danger); padding: 10px; border-radius: 8px; font-weight: 600; border: none;
}
.btn-cancel:hover { background: var(--danger); color: white; opacity: 1; }
</style>