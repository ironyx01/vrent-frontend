<script setup>
const props = defineProps({
  bien: { type: Object, required: true },
})

defineEmits(['click'])

function loyerPourMois(moisInfo) {
  const historique = props.bien.historique_loyers || []
  const moisDate = new Date(moisInfo.annee, moisInfo.moisIndex, 1)

  const applicables = historique
    .filter(h => {
      const [y, m, d] = h.date_effet.split('-').map(Number)
      const dateEffet = new Date(y, m - 1, d)
      return dateEffet <= moisDate
    })
    .sort((a, b) => {
      const [yA, mA, dA] = a.date_effet.split('-').map(Number)
      const [yB, mB, dB] = b.date_effet.split('-').map(Number)
      return new Date(yB, mB - 1, dB) - new Date(yA, mA - 1, dA)
    })

  return applicables.length ? parseFloat(applicables[0].montant) : parseFloat(props.bien.loyer_mensuel) || 0
}

function detteCumulee() {
  const aujourdHui = new Date()
  const moisActuel = new Date(aujourdHui.getFullYear(), aujourdHui.getMonth(), 1)

  let total = 0

  for (const locataire of props.bien.locataires) {
    if (locataire.caution_multiplicateur > 0 && !locataire.caution_recue && locataire.date_entree) {
      const arrivee = new Date(locataire.date_entree)
      const loyerEntree = loyerPourMois({ annee: arrivee.getFullYear(), moisIndex: arrivee.getMonth() })
      total += locataire.caution_multiplicateur * loyerEntree
    }
    if (!locataire.date_entree) continue

    const arrivee = new Date(locataire.date_entree)
    const curseur = new Date(arrivee.getFullYear(), arrivee.getMonth(), 1)

    while (curseur <= moisActuel) {
      const paiement = locataire.paiements.find(p => {
        const d = new Date(p.mois)
        return d.getFullYear() === curseur.getFullYear() && d.getMonth() === curseur.getMonth()
      })

      if (paiement) {
        if (paiement.statut === 'partiel') {
          const loyerDuMois = loyerPourMois({ annee: curseur.getFullYear(), moisIndex: curseur.getMonth() })
          const reste = loyerDuMois - parseFloat(paiement.montant)
          if (reste > 0) total += reste
        }
        // statut 'paye' : rien à ajouter, mois soldé
      } else {
        const estMoisActuel = curseur.getFullYear() === moisActuel.getFullYear() && curseur.getMonth() === moisActuel.getMonth()
        const estMoisPasse = curseur < moisActuel

        if (estMoisPasse) {
          total += loyerPourMois({ annee: curseur.getFullYear(), moisIndex: curseur.getMonth() })
        } else if (estMoisActuel && aujourdHui.getDate() > 10) {
          total += loyerPourMois({ annee: curseur.getFullYear(), moisIndex: curseur.getMonth() })
        }
      }

      curseur.setMonth(curseur.getMonth() + 1)
    }
  }

  return total
}

function nomsLocataires() {
  if (props.bien.locataires.length === 0) return 'Aucun locataire'
  return props.bien.locataires.map(l => l.nom).join(' & ')
}
</script>

<template>
  <div class="card" @click="$emit('click')" role="button" tabindex="0" @keyup.enter="$emit('click')">
    <div class="lieu-titre">
      {{ bien.adresse }}, {{ bien.code_postal }} {{ bien.ville }}
      <span v-if="bien.informations_supplementaires"> ({{ bien.informations_supplementaires }})</span>
    </div>
    <div class="locataire-nom">{{ nomsLocataires() }}</div>
    <div class="dette-label">Dette Cumulée</div>
    <div class="retard-montant">{{ detteCumulee().toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) }}</div>
  </div>
</template>

<style scoped>
.card {
  background: var(--card);
  padding: 24px;
  border-radius: 16px;
  box-shadow: 0 8px 24px var(--shadow);
  border: 1px solid var(--border);
  text-align: center;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}
.lieu-titre {
  font-weight: 600;
  font-size: 15px;
  color: var(--primary);
  margin-bottom: 6px;
}
.locataire-nom {
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 16px;
  min-height: 18px;
}
.dette-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 2px;
  opacity: 0.5;
}
.retard-montant {
  font-size: 30px;
  font-weight: 700;
  color: var(--danger);
  margin-top: 4px;
}
.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 32px var(--shadow);
}
</style>