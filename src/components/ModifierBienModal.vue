<script setup>
import { ref, watch } from 'vue'
import api from '../services/api'
import Modal from './Modal.vue'

const props = defineProps({
  show: Boolean,
  bien: Object,
})
const emit = defineEmits(['close', 'modifie'])

const adresse = ref('')
const codePostal = ref('')
const ville = ref('')
const informationsSupplementaires = ref('')
const loyerMensuel = ref('')
const historique = ref([])
const nouveauMontant = ref('')
const nouvelleDateEffet = ref('')
const erreur = ref(null)
const modifiable = ref(false)

// Regroupement de la réinitialisation des champs lorsque le bien change
watch(() => props.bien, (b) => {
  if (b) {
    adresse.value = b.adresse || ''
    codePostal.value = b.code_postal || ''
    ville.value = b.ville || ''
    informationsSupplementaires.value = b.informations_supplementaires || ''
    loyerMensuel.value = b.loyer_mensuel || ''
    historique.value = b.historique_loyers || []
  }
}, { immediate: true })

watch(() => props.show, (val) => {
  if (val) {
    modifiable.value = false
    erreur.value = null
  }
})

async function ajouterAugmentation() {
  try {
    await api.post('loyers-historique/', {
      bien: props.bien.id,
      montant: nouveauMontant.value,
      date_effet: nouvelleDateEffet.value,
    })
    loyerMensuel.value = nouveauMontant.value
    nouveauMontant.value = ''
    nouvelleDateEffet.value = ''
    emit('modifie')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout de l'augmentation."
  }
}

async function enregistrer() {
  erreur.value = null
  try {
    await api.patch(`biens/${props.bien.id}/`, {
      adresse: adresse.value,
      code_postal: codePostal.value,
      ville: ville.value,
      informations_supplementaires: informationsSupplementaires.value,
      loyer_mensuel: loyerMensuel.value,
    })
    emit('modifie')
  } catch (err) {
    erreur.value = "Erreur lors de la modification du bien."
  }
}
</script>

<template>
  <Modal :show="show" title="Informations du bien" @close="emit('close')">
    <form @submit.prevent="modifiable ? enregistrer() : (modifiable = true)" class="form-stack">
      <label>Adresse
        <input v-model="adresse" type="text" required :disabled="!modifiable" />
      </label>
      <label>Code postal
        <input v-model="codePostal" type="text" required :disabled="!modifiable" />
      </label>
      <label>Ville
        <input v-model="ville" type="text" required :disabled="!modifiable" />
      </label>
      <label>Loyer mensuel (€)
          <span class="hint-text">Si vous voulez changer le loyer, merci de passer par la section "Enregistrer un nouveau loyer" en bas de cette pop-up et appuyer sur "Ajouter".</span>
          <input v-model="loyerMensuel" type="number" step="0.01" required disabled />
      </label>
      <label>Informations supplémentaires
        <textarea v-model="informationsSupplementaires" class="fixed-textarea" :disabled="!modifiable"></textarea>
      </label>

      <button v-if="!modifiable" type="submit" class="btn-secondary">Modifier</button>
      
        <div v-if="historique.length > 0" class="historique-section">
        <p class="historique-titre">Évolution des loyers</p>
        <ul class="historique-list">
            <li v-for="h in historique" :key="h.id">{{ h.montant }} € à partir du {{ h.date_effet }}</li>
        </ul>
        </div>

        <div v-if="modifiable" class="ajout-augmentation">
        <p class="historique-titre">Enregistrer un nouveau loyer</p>
        <input v-model="nouveauMontant" type="number" step="0.01" placeholder="Nouveau montant (€)" />
        <input v-model="nouvelleDateEffet" type="date" />
        <button type="button" class="btn-secondary" @click="ajouterAugmentation">Ajouter</button>
        </div>

      <button v-if="modifiable" type="submit" class="btn-primary">Enregistrer les modifications</button>

      <p v-if="erreur" class="error-text">{{ erreur }}</p>
    </form>
  </Modal>
</template>

<style scoped>
.form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 360px; margin: 0 auto; }
.form-stack label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.fixed-textarea { height: 90px; resize: none; overflow-y: auto; }
input:disabled, textarea:disabled { background: var(--bg); color: var(--text-muted); cursor: default; }
fieldset { border: 1px solid var(--border); border-radius: 8px; padding: 12px; margin: 0; }
legend { font-size: 12px; color: var(--text-muted); font-weight: 600; padding: 0 4px; }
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
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
.historique-list li { padding: 4px 0; border-bottom: 1px solid var(--border); }
.historique-titre { font-size: 13px; font-weight: 600; color: var(--text-muted); margin: 0 0 8px; }
.historique-list { list-style: none; padding: 0; margin: 0 0 16px; font-size: 13px; color: var(--text-muted); }
.historique-list li { padding: 4px 0; border-bottom: 1px solid var(--border); }
.ajout-augmentation { display: flex; flex-direction: column; gap: 8px; margin-bottom: 4px; }
.hint-text { font-size: 11px; color: var(--text-muted); font-weight: 400; font-style: italic; }
</style>