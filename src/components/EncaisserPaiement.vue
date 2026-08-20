<script setup>
import { ref, onMounted, computed } from 'vue'
import api from '../services/api'

const emit = defineEmits(['encaisse'])

const biens = ref([])
const locataireId = ref('')
const montantRecu = ref('')
const dateReception = ref(new Date().toISOString().split('T')[0])
const erreur = ref(null)
const enCours = ref(false)
const resultat = ref(null)

async function charger() {
  const response = await api.get('biens/')
  biens.value = response.data
}
onMounted(charger)

const optionsLocataires = computed(() => {
  const options = []
  for (const bien of biens.value) {
    for (const locataire of bien.locataires) {
      options.push({ id: locataire.id, label: `${locataire.nom} — ${bien.adresse}, ${bien.ville}` })
    }
  }
  return options
})

function loyerPourMois(bien, annee, moisIndex) {
  const historique = bien.historique_loyers || []
  const moisDate = new Date(annee, moisIndex, 1)
  const applicables = historique
    .filter(h => new Date(h.date_effet) <= moisDate)
    .sort((a, b) => new Date(b.date_effet) - new Date(a.date_effet))
  return applicables.length ? parseFloat(applicables[0].montant) : parseFloat(bien.loyer_mensuel) || 0
}

function trouverBienEtLocataire(id) {
  for (const bien of biens.value) {
    const locataire = bien.locataires.find(l => l.id === id)
    if (locataire) return { bien, locataire }
  }
  return null
}

function listeMoisDus(bien, locataire) {
  if (!locataire.date_entree) return []
  const aujourdHui = new Date()
  const moisActuel = new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), 1)
  const arrivee = new Date(locataire.date_entree)
  const curseur = new Date(arrivee.getFullYear(), arrivee.getMonth(), 1)

  const mois = []
  while (curseur <= moisActuel) {
    mois.push({ annee: curseur.getFullYear(), moisIndex: curseur.getMonth() })
    curseur.setMonth(curseur.getMonth() + 1)
  }
  return mois
}

async function handleSubmit() {
  erreur.value = null
  resultat.value = null

  const trouve = trouverBienEtLocataire(locataireId.value)
  if (!trouve) {
    erreur.value = "Sélectionne un locataire."
    return
  }
  const { bien, locataire } = trouve

  let montantRestant = parseFloat(montantRecu.value)
  if (isNaN(montantRestant) || montantRestant <= 0) {
    erreur.value = "Montant invalide."
    return
  }

  const moisDus = listeMoisDus(bien, locataire)
  const moisTraites = []

  enCours.value = true
  try {
    for (const m of moisDus) {
      if (montantRestant <= 0) break

      const paiementExistant = locataire.paiements.find(p => {
        const d = new Date(p.mois)
        return d.getFullYear() === m.annee && d.getMonth() === m.moisIndex
      })

      if (paiementExistant && paiementExistant.statut === 'paye') continue

      const loyerMois = loyerPourMois(bien, m.annee, m.moisIndex)
      const dejaVerse = paiementExistant && paiementExistant.statut === 'partiel' ? parseFloat(paiementExistant.montant) : 0
      const restantDu = loyerMois - dejaVerse
      if (restantDu <= 0) continue

      let nouveauMontant, nouveauStatut
      if (montantRestant >= restantDu) {
        nouveauMontant = loyerMois
        nouveauStatut = 'paye'
        montantRestant -= restantDu
      } else {
        nouveauMontant = dejaVerse + montantRestant
        nouveauStatut = 'partiel'
        montantRestant = 0
      }

      const moisFormate = `${m.annee}-${String(m.moisIndex + 1).padStart(2, '0')}-01`

      if (paiementExistant) {
        await api.patch(`paiements/${paiementExistant.id}/`, {
          montant: nouveauMontant,
          statut: nouveauStatut,
          date_paiement: dateReception.value,
        })
      } else {
        await api.post('paiements/', {
          locataire: locataire.id,
          mois: moisFormate,
          montant: nouveauMontant,
          statut: nouveauStatut,
          date_paiement: dateReception.value,
        })
      }

      moisTraites.push({ label: `${m.moisIndex + 1}/${m.annee}`, statut: nouveauStatut })
    }

    resultat.value = {
      moisTraites,
      excedent: montantRestant,
    }

    montantRecu.value = ''
    emit('encaisse')
    await charger()
  } catch (err) {
    erreur.value = "Erreur lors de l'enregistrement du paiement."
  } finally {
    enCours.value = false
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit" class="form-stack">
    <label>Locataire
      <select v-model="locataireId" required>
        <option value="" disabled>Sélectionner un locataire</option>
        <option v-for="opt in optionsLocataires" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
      </select>
    </label>

    <label>Montant reçu (€)
      <input v-model="montantRecu" type="number" step="0.01" required />
    </label>

    <label>Date de réception
      <input v-model="dateReception" type="date" required />
    </label>

    <button type="submit" class="btn-primary" :disabled="enCours">
      {{ enCours ? 'Traitement en cours...' : 'Encaisser et répartir' }}
    </button>

    <p v-if="erreur" class="error-text">{{ erreur }}</p>

    <div v-if="resultat" class="resultat">
      <p v-if="resultat.moisTraites.length === 0">Aucun mois impayé à régler pour ce locataire.</p>
      <template v-else>
        <p><strong>Mois mis à jour :</strong></p>
        <ul>
          <li v-for="(m, i) in resultat.moisTraites" :key="i">{{ m.label }} — {{ m.statut === 'paye' ? 'Payé' : 'Partiel' }}</li>
        </ul>
      </template>
      <p v-if="resultat.excedent > 0" class="excedent">
        {{ resultat.excedent.toFixed(2) }} € n'ont pas pu être affectés (plus de mois impayés).
      </p>
    </div>
  </form>
</template>

<style scoped>
.form-stack { display: flex; flex-direction: column; gap: 14px; max-width: 380px; margin: 0 auto; }
.form-stack label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.btn-primary { background: var(--primary); color: white; padding: 10px; border-radius: 8px; font-weight: 600; margin-top: 4px; border: none; transition: background 0.2s; }
.btn-primary:hover { background: var(--primary-dark); opacity: 1; }
.btn-primary:disabled { opacity: 0.6; cursor: default; }
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
.resultat { margin-top: 8px; padding: 12px; background: var(--bg); border-radius: 8px; font-size: 13px; }
.resultat ul { margin: 8px 0 0; padding-left: 18px; }
.excedent { color: var(--warning); font-weight: 600; margin-top: 8px; }
</style>