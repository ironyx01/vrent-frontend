<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import api from '../services/api'
import MarquerPaiementModal from './MarquerPaiementModal.vue'
import VoirPaiementModal from './VoirPaiementModal.vue'
import ModifierLocataireModal from './ModifierLocataireModal.vue'

const props = defineProps({
  biens: { type: Array, required: true },
})
const emit = defineEmits(['changement'])

const NOMS_MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const aujourdHui = new Date()

const lignes = computed(() => {
  const result = []
  for (const bien of props.biens) {
    for (const locataire of bien.locataires) {
      result.push({ locataire, bien })
    }
  }
  return result
})

// le calendrier commence au mois d'arrivée du locataire le plus ancien
const moisListe = computed(() => {
  const moisActuel = new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), 1)
  const datesArrivee = lignes.value
    .map(({ locataire }) => locataire.date_entree ? new Date(locataire.date_entree) : null)
    .filter(Boolean)

  let min = datesArrivee.length ? new Date(Math.min(...datesArrivee)) : moisActuel
  min = new Date(min.getFullYear(), min.getMonth(), 1)
  if (min > moisActuel) min = moisActuel

  const result = []
  const curseur = new Date(min)
  while (curseur <= moisActuel) {
    result.push({ annee: curseur.getFullYear(), moisIndex: curseur.getMonth() })
    curseur.setMonth(curseur.getMonth() + 1)
  }
  return result
})

const anneesGroupes = computed(() => {
  const groupes = []
  for (const m of moisListe.value) {
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier.annee === m.annee) dernier.count++
    else groupes.push({ annee: m.annee, count: 1 })
  }
  return groupes
})

function paiementPour(locataire, moisInfo) {
  return locataire.paiements.find(p => {
    const d = new Date(p.mois)
    return d.getFullYear() === moisInfo.annee && d.getMonth() === moisInfo.moisIndex
  })
}

function loyerPourMois(bien, moisInfo) {
  const historique = bien.historique_loyers || []
  const moisDate = new Date(moisInfo.annee, moisInfo.moisIndex, 1)
  const applicables = historique
    .filter(h => new Date(h.date_effet) <= moisDate)
    .sort((a, b) => new Date(b.date_effet) - new Date(a.date_effet))
  return applicables.length ? parseFloat(applicables[0].montant) : parseFloat(bien.loyer_mensuel) || 0
}

function avantArrivee(locataire, moisInfo) {
  if (!locataire.date_entree) return false
  const arrivee = new Date(locataire.date_entree)
  const moisArrivee = new Date(arrivee.getFullYear(), arrivee.getMonth(), 1)
  const moisCellule = new Date(moisInfo.annee, moisInfo.moisIndex, 1)
  return moisCellule < moisArrivee
}

function estMoisArrivee(locataire, moisInfo) {
  if (!locataire.date_entree) return false
  const arrivee = new Date(locataire.date_entree)
  return arrivee.getFullYear() === moisInfo.annee && arrivee.getMonth() === moisInfo.moisIndex
}

function statutCellule(locataire, moisInfo) {
  if (avantArrivee(locataire, moisInfo)) {
    return { label: '', classe: 'na', paiement: null, clicable: false }
  }

  const paiement = paiementPour(locataire, moisInfo)
  if (paiement) {
    if (paiement.statut === 'partiel') {
      return { label: 'Partiel', classe: 'partiel', paiement, clicable: true }
    }
    return { label: 'Payé', classe: 'paye', paiement, clicable: true }
  }

  const estMoisActuel = moisInfo.annee === aujourdHui.getFullYear() && moisInfo.moisIndex === aujourdHui.getMonth()
  const estMoisPasse = moisInfo.annee < aujourdHui.getFullYear() ||
    (moisInfo.annee === aujourdHui.getFullYear() && moisInfo.moisIndex < aujourdHui.getMonth())

  if (estMoisPasse) return { label: 'Impayé', classe: 'impaye', paiement: null, clicable: true }
  if (estMoisActuel && aujourdHui.getDate() > 10) return { label: 'En retard', classe: 'retard', paiement: null, clicable: true }
  return { label: '—', classe: 'vide', paiement: null, clicable: true }
}

// pop-up de saisie de paiement
const showMarquerModal = ref(false)
const locataireSelectionne = ref(null)
const bienSelectionne = ref(null)
const moisSelectionne = ref(null)

function ouvrirMarquerModal(locataire, bien, moisInfo) {
  locataireSelectionne.value = locataire
  bienSelectionne.value = bien
  moisSelectionne.value = moisInfo
  showMarquerModal.value = true
}

function moisLabelSelectionne() {
  if (!moisSelectionne.value) return ''
  return `${NOMS_MOIS[moisSelectionne.value.moisIndex]} ${moisSelectionne.value.annee}`
}

function onConfirme() {
  showMarquerModal.value = false
  emit('changement')
}

// pop-up de consultation de paiement
const showVoirModal = ref(false)
const paiementSelectionne = ref(null)

function ouvrirVoirModal(locataire, bien, moisInfo, paiement) {
  locataireSelectionne.value = locataire
  bienSelectionne.value = bien
  moisSelectionne.value = moisInfo
  paiementSelectionne.value = paiement
  showVoirModal.value = true
}

async function onAnnule(paiementId) {
  try {
    await api.delete(`paiements/${paiementId}/`)
    showVoirModal.value = false
    emit('changement')
  } catch (err) {
    alert("Erreur lors de l'annulation du paiement.")
  }
}

function onCellClick(locataire, bien, moisInfo, cellule) {
  if (!cellule.clicable) return
  if (cellule.paiement) {
    ouvrirVoirModal(locataire, bien, moisInfo, cellule.paiement)
  } else {
    ouvrirMarquerModal(locataire, bien, moisInfo)
  }
}

// pop-up de modification du locataire
const showModifierLocataire = ref(false)
const locataireAModifier = ref(null)

function ouvrirModifierLocataire(locataire) {
  locataireAModifier.value = locataire
  showModifierLocataire.value = true
}

function onLocataireModifie() {
  showModifierLocataire.value = false
  emit('changement')
}

// positionne le tableau sur le mois actuel par défaut
const tableWrapperRef = ref(null)

function scrollerVersLaDroite() {
  nextTick(() => {
    if (tableWrapperRef.value) {
      tableWrapperRef.value.scrollLeft = tableWrapperRef.value.scrollWidth
    }
  })
}

const resteAPayer = computed(() => {
  if (!paiementSelectionne.value || paiementSelectionne.value.statut !== 'partiel') return null
  if (!bienSelectionne.value || !moisSelectionne.value) return null
  const loyer = loyerPourMois(bienSelectionne.value, moisSelectionne.value)
  return loyer - parseFloat(paiementSelectionne.value.montant)
})

watch(moisListe, scrollerVersLaDroite, { immediate: true })
</script>

<template>
  <div v-if="lignes.length === 0" class="empty-text">Aucun locataire enregistré.</div>

  <div v-else class="table-wrapper" ref="tableWrapperRef">
    <table>
      <thead>
        <tr>
          <th class="col-locataire head-annee"></th>
          <th v-for="(g, i) in anneesGroupes" :key="i" class="head-annee" :colspan="g.count">{{ g.annee }}</th>
        </tr>
        <tr>
          <th class="col-locataire head-mois">Locataire</th>
          <th v-for="(m, i) in moisListe" :key="i" class="head-mois">{{ NOMS_MOIS[m.moisIndex] }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ locataire, bien } in lignes" :key="locataire.id">
          <td class="col-locataire">
            <button type="button" class="nom-locataire-btn" @click="ouvrirModifierLocataire(locataire)">
              {{ locataire.nom }}
            </button>
          </td>
          <td v-for="(m, i) in moisListe" :key="i">
            <button
              v-if="statutCellule(locataire, m).clicable"
              type="button"
              :class="['status-pill', statutCellule(locataire, m).classe]"
              @click="onCellClick(locataire, bien, m, statutCellule(locataire, m))"
            >
              {{ statutCellule(locataire, m).label }}
            </button>
            <span v-else class="status-pill na"></span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <MarquerPaiementModal
    :show="showMarquerModal"
    :locataire="locataireSelectionne"
    :mois-info="moisSelectionne"
    :mois-label="moisLabelSelectionne()"
    :loyer-par-defaut="bienSelectionne?.loyer_mensuel"
    :afficher-caution="locataireSelectionne && moisSelectionne && estMoisArrivee(locataireSelectionne, moisSelectionne)"
    @close="showMarquerModal = false"
    @confirme="onConfirme"
  />

  <VoirPaiementModal
    :show="showVoirModal"
    :locataire="locataireSelectionne"
    :paiement="paiementSelectionne"
    :reste-a-payer="resteAPayer"
    @close="showVoirModal = false"
    @annule="onAnnule"
  />

  <ModifierLocataireModal
    :show="showModifierLocataire"
    :locataire="locataireAModifier"
    @close="showModifierLocataire = false"
    @modifie="onLocataireModifie"
  />
</template>

<style scoped>
.empty-text { color: var(--text-muted); font-size: 13px; padding: 16px 0; }
.table-wrapper {
  background: var(--card);
  border-radius: 12px;
  border: 1px solid var(--border);
  overflow-x: auto;
  max-width: 100%;
}
table { width: 100%; border-collapse: separate; border-spacing: 0; }
thead th { position: sticky; top: 0; z-index: 10; background: var(--card); border-bottom: 1px solid var(--border); }
thead tr:nth-child(2) th { top: 37px; }
.col-locataire {
  position: sticky; left: 0; z-index: 20; background: var(--card);
  border-right: 2px solid var(--primary); text-align: left; padding: 12px 20px;
  white-space: nowrap; min-width: 160px;
}
thead th.col-locataire { z-index: 30; }
/* correctif : la cellule d'angle cumule les 2 classes, on force un fond opaque qui gagne toujours */
.col-locataire.head-annee { background: var(--card); }

.nom-locataire-btn {
  background: transparent;
  border: none;
  padding: 0;
  font: inherit;
  color: var(--text);
  font-weight: 500;
  cursor: pointer;
}
.nom-locataire-btn:hover { text-decoration: underline; color: var(--primary); opacity: 1; }

th, td {
  padding: 10px 14px; border-bottom: 1px solid var(--border);
  border-right: 1px solid var(--border); text-align: center; white-space: nowrap;
}
.head-annee { background: rgba(46, 204, 113, 0.08); font-weight: 700; color: var(--primary); }
.head-mois { font-size: 12px; font-weight: 600; color: var(--text-muted); }
.status-pill {
  padding: 4px 10px; border-radius: 8px; font-size: 11px; font-weight: 600;
  display: inline-block; min-width: 70px; border: none; font-family: 'Poppins', sans-serif;
}
.status-pill.paye { background: var(--primary); color: white; cursor: pointer; }
.status-pill.retard { background: var(--warning); color: #663c00; cursor: pointer; }
.status-pill.impaye { background: var(--danger); color: white; cursor: pointer; }
.status-pill.vide { background: var(--border); color: var(--text-muted); cursor: pointer; }
.status-pill.na { background: transparent; min-width: 0; padding: 4px 0; }
.status-pill.partiel { background: var(--partiel); color: white; cursor: pointer; }
</style>