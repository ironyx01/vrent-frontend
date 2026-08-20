<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { jsPDF } from 'jspdf'
import api from '../services/api'
import { username } from '../services/auth'
import Modal from './Modal.vue'

const NOMS_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const NOMS_MOIS_MAJ = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const LABELS_STATUT = { paye: 'Payé', partiel: 'Partiel' }
const LABELS_TRIMESTRE = ['1er trimestre', '2e trimestre', '3e trimestre', '4e trimestre']
const CLE_STOCKAGE_PREFIX = 'vrent-document-'

const TYPES_DOCUMENTS = [
  { value: 'quittance', label: 'Quittance de loyer', disponible: true },
  { value: 'bail', label: 'Bail', disponible: true },
  { value: 'etat_lieux', label: 'État des lieux', disponible: true },
  { value: 'acte_cautionnement', label: 'Acte de cautionnement', disponible: true },
  { value: 'avenant', label: 'Avenant au bail', disponible: true },
  { value: 'releve_annuel', label: 'Relevé annuel des paiements', disponible: true },
]

const typeDocument = ref('')
const showModal = ref(false)
const biens = ref([])
const bienId = ref('')
const locataireId = ref('')
const paiementId = ref('')
const historiqueId = ref('')
const anneeSelectionnee = ref('')
const erreur = ref(null)
const contenuDocument = ref('')
const nomFichierAGenerer = ref('document.pdf')
const titreModal = computed(() => TYPES_DOCUMENTS.find(t => t.value === typeDocument.value)?.label || '')
const urlEtatDesLieux = computed(() => `${import.meta.env.BASE_URL}documents/etat-des-lieux-meuble.pdf`)

async function chargerBiens() {
  try {
    erreur.value = null
    const response = await api.get('biens/')
    biens.value = response.data || []
  } catch (err) {
    console.error(err)
    biens.value = []
    erreur.value = "Impossible de charger les biens."
  }
}
onMounted(chargerBiens)

function ouvrirDocument(type) {
  typeDocument.value = type
  bienId.value = ''
  locataireId.value = ''
  paiementId.value = ''
  historiqueId.value = ''
  anneeSelectionnee.value = ''
  contenuDocument.value = ''
  erreur.value = null
  nomFichierAGenerer.value = 'document.pdf'
  showModal.value = true
}

function reinitialiserSelectionBien() {
  locataireId.value = ''
  paiementId.value = ''
  historiqueId.value = ''
  anneeSelectionnee.value = ''
}

function reinitialiserSelectionLocataire() {
  paiementId.value = ''
  historiqueId.value = ''
  anneeSelectionnee.value = ''
}

const bienSelectionne = computed(() => biens.value.find(b => String(b.id) === String(bienId.value)) || null)
const locataireSelectionne = computed(() => bienSelectionne.value?.locataires.find(l => String(l.id) === String(locataireId.value)) || null)

function formatMontant(montant) {
  const valeur = parseFloat(montant)
  if (Number.isNaN(valeur)) return '0,00 €'
  return valeur
    .toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
    .replace(/[\u202F\u00A0]/g, ' ')
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR')
}

function adresseComplete(bien) {
  if (!bien) return ''
  const base = `${bien.adresse}, ${bien.code_postal} ${bien.ville}`.trim()
  return bien.informations_supplementaires ? `${base} (${bien.informations_supplementaires})` : base
}

function trimestreIRL(dateStr) {
  if (!dateStr) return '[Trimestre de référence de l\'IRL indiquée sur le bail]'
  const date = new Date(dateStr)
  const trimestre = Math.floor(date.getMonth() / 3)
  return `${LABELS_TRIMESTRE[trimestre]} ${date.getFullYear()}`
}

function nombreEnLettres(nombre) {
  nombre = Math.floor(Number(nombre) || 0)
  if (nombre === 0) return 'zéro'

  const unites = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
  const dizaines = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt']

  function convertirCentaine(n) {
    let mots = ''
    const centaines = Math.floor(n / 100)
    const reste = n % 100
    if (centaines > 0) {
      mots += centaines > 1 ? unites[centaines] + ' cents' : 'cent'
      if (reste > 0) mots += ' '
    }
    if (reste > 0) {
      if (reste < 20) {
        mots += unites[reste]
      } else {
        const d = Math.floor(reste / 10)
        const u = reste % 10
        if (d === 7 || d === 9) {
          mots += dizaines[d] + (u === 1 ? '-et-onze' : '-' + unites[10 + u])
        } else {
          mots += dizaines[d]
          if (u === 1 && d !== 8) mots += '-et-un'
          else if (u > 0) mots += '-' + unites[u]
          else if (d === 8) mots += 's'
        }
      }
    }
    return mots
  }

  const millions = Math.floor(nombre / 1000000)
  const milliers = Math.floor((nombre % 1000000) / 1000)
  const reste = nombre % 1000

  let resultat = ''
  if (millions > 0) resultat += convertirCentaine(millions) + ' million' + (millions > 1 ? 's' : '') + ' '
  if (milliers > 0) resultat += milliers === 1 ? 'mille ' : convertirCentaine(milliers) + ' mille '
  if (reste > 0 || resultat === '') resultat += convertirCentaine(reste)

  return resultat.trim()
}

function montantEnLettres(montant) {
  const valeur = Number(montant) || 0
  const entier = Math.floor(valeur)
  const centimes = Math.round((valeur - entier) * 100)
  let texte = `${nombreEnLettres(entier)} euro${entier > 1 ? 's' : ''}`
  if (centimes > 0) texte += ` et ${nombreEnLettres(centimes)} centime${centimes > 1 ? 's' : ''}`
  return texte
}

function formatDateLettres(date) {
  return `${date.getDate()} ${NOMS_MOIS[date.getMonth()]} ${date.getFullYear()}`
}

function cleDocument() {
  return JSON.stringify({
    type: typeDocument.value,
    bien: bienId.value,
    locataire: locataireId.value,
    paiement: paiementId.value,
    historique: historiqueId.value,
    annee: anneeSelectionnee.value,
  })
}

// ---- Quittance de loyer ----

const paiementsPayes = computed(() => {
  if (!locataireSelectionne.value) return []
  return [...locataireSelectionne.value.paiements]
    .filter(p => p.statut === 'paye')
    .sort((a, b) => new Date(b.mois) - new Date(a.mois))
})

function labelMois(mois) {
  const date = new Date(mois)
  return Number.isNaN(date.getTime()) ? '' : `${NOMS_MOIS[date.getMonth()]} ${date.getFullYear()}`
}

function construireContenuQuittance() {
  const paiement = paiementsPayes.value.find(p => String(p.id) === String(paiementId.value))
  if (!paiement || !bienSelectionne.value || !locataireSelectionne.value) return

  const dateAujourdhui = new Date().toLocaleDateString('fr-FR')

  contenuDocument.value = [
    'QUITTANCE DE LOYER',
    '',
    `Je soussigné(e) ${username.value},`,
    '',
    `certifie avoir reçu de ${locataireSelectionne.value.nom},`,
    `la somme de ${formatMontant(paiement.montant)},`,
    `au titre du loyer et charges du logement situé :`,
    adresseComplete(bienSelectionne.value),
    `pour la période de ${labelMois(paiement.mois)}.`,
    '',
    `Paiement reçu le ${formatDate(paiement.date_paiement)}.`,
    '',
    `Fait le ${dateAujourdhui}`,
    '',
    'Signature du bailleur :',
  ].join('\n')

  const nom = locataireSelectionne.value.nom.replace(/\s+/g, '_')
  const mois = labelMois(paiement.mois).replace(/\s+/g, '_')
  nomFichierAGenerer.value = `Quittance_${nom}_${mois}.pdf`
}

// ---- Avenant au bail ----

const historiqueTrie = computed(() => {
  if (!bienSelectionne.value) return []
  return [...(bienSelectionne.value.historique_loyers || [])].sort((a, b) => new Date(a.date_effet) - new Date(b.date_effet))
})

const augmentationsDisponibles = computed(() => {
  return historiqueTrie.value.slice(1).map((h, i) => ({ ...h, ancienMontant: historiqueTrie.value[i].montant }))
})

function construireContenuAvenant() {
  const augmentation = augmentationsDisponibles.value.find(h => String(h.id) === String(historiqueId.value))
  if (!augmentation || !bienSelectionne.value || !locataireSelectionne.value) return

  const dateAujourdhui = new Date().toLocaleDateString('fr-FR')

  contenuDocument.value = [
    'AVENANT AU BAIL',
    '',
    'Entre les soussignés,',
    `${username.value}, bailleur,`,
    `${locataireSelectionne.value.nom}, locataire,`,
    '',
    'il a été convenu ce qui suit concernant le logement situé :',
    adresseComplete(bienSelectionne.value),
    '',
    `Le loyer mensuel, précédemment fixé à ${formatMontant(augmentation.ancienMontant)},`,
    `est porté à ${formatMontant(augmentation.montant)}`,
    `à compter du ${formatDate(augmentation.date_effet)}.`,
    '',
    'Toutes les autres clauses du bail initial demeurent inchangées.',
    '',
    `Fait le ${dateAujourdhui}`,
    '',
    'Signature du bailleur :',
    '',
    'Signature du locataire :',
  ].join('\n')

  const nom = locataireSelectionne.value.nom.replace(/\s+/g, '_')
  const dateEffet = formatDate(augmentation.date_effet).replace(/\//g, '-')
  nomFichierAGenerer.value = `Avenant_${nom}_${dateEffet}.pdf`
}

// ---- Relevé annuel des paiements ----

const anneesDisponibles = computed(() => {
  if (!locataireSelectionne.value) return []
  const annees = new Set()
  for (const p of locataireSelectionne.value.paiements) {
    const d = new Date(p.mois)
    if (!Number.isNaN(d.getTime())) annees.add(d.getFullYear())
  }
  annees.add(new Date().getFullYear())
  return Array.from(annees).sort((a, b) => b - a)
})

function construireContenuReleve() {
  if (!anneeSelectionnee.value || !bienSelectionne.value || !locataireSelectionne.value) return
  const annee = parseInt(anneeSelectionnee.value)

  const lignes = [
    'RELEVÉ ANNUEL DES PAIEMENTS',
    '',
    `Locataire : ${locataireSelectionne.value.nom}`,
    `Logement : ${adresseComplete(bienSelectionne.value)}`,
    `Année : ${annee}`,
    '',
  ]

  let total = 0

  for (let moisIndex = 0; moisIndex < 12; moisIndex++) {
    const paiement = locataireSelectionne.value.paiements.find(p => {
      const d = new Date(p.mois)
      return d.getFullYear() === annee && d.getMonth() === moisIndex
    })

    if (paiement && (paiement.statut === 'paye' || paiement.statut === 'partiel')) {
      total += parseFloat(paiement.montant) || 0
      lignes.push(`${NOMS_MOIS_MAJ[moisIndex]} : ${LABELS_STATUT[paiement.statut]} - ${formatMontant(paiement.montant)} (reçu le ${formatDate(paiement.date_paiement)})`)
    } else {
      lignes.push(`${NOMS_MOIS_MAJ[moisIndex]} : Aucun paiement enregistré`)
    }
  }

  lignes.push('', `Total perçu sur l'année ${annee} : ${formatMontant(total)}`, '')
  lignes.push(`Fait le ${new Date().toLocaleDateString('fr-FR')}`, '', 'Signature du bailleur :')

  contenuDocument.value = lignes.join('\n')
  const nom = locataireSelectionne.value.nom.replace(/\s+/g, '_')
  nomFichierAGenerer.value = `Releve_annuel_${nom}_${annee}.pdf`
}

// ---- Acte de cautionnement ----

function construireContenuActeCautionnement() {
  if (!bienSelectionne.value || !locataireSelectionne.value) return

  const bien = bienSelectionne.value
  const locataire = locataireSelectionne.value
  const loyer = Number.isFinite(parseFloat(bien.loyer_mensuel)) ? parseFloat(bien.loyer_mensuel) : 0
  const engagement = loyer * 12
  const dateAujourdhui = formatDateLettres(new Date())

  const lignes = [
    'ACTE DE CAUTIONNEMENT',
    '',
    'Je soussigné(e) [Prénom et nom de la caution]____________________________,',
    'né(e) le [Date de naissance]________________, à [Commune]_______________',
    '_________________________________________________________________,',
    'résidant à l\'adresse suivante : [Adresse de la caution]______________________',
    '_________________________________________________________________,',
    'déclare me porter caution solidaire de',
    `${locataire.nom} pour les obligations résultant du bail qui lui a`,
    `été consenti par le bailleur ${username.value}, demeurant [Adresse`,
    'du bailleur] pour la location du logement situé',
    `${adresseComplete(bien)}.`,
    '',
    `J'ai pris connaissance du montant du loyer de ${montantEnLettres(loyer)},`,
    `soit ${formatMontant(loyer)} par mois. Il sera révisé annuellement`,
    `tous les 1er janvier selon la variation de l'indice de référence`,
    `des loyers publié par l'INSEE au ${trimestreIRL(locataire.date_entree)}.`,
    '',
    'Cet engagement vaut pour le paiement, en cas de défaillance du',
    'locataire, des loyers, des indemnités d\'occupation, des charges,',
    'des réparations et des dégradations locatives, des impôts et',
    'taxes, des frais et dépens de procédure, des coûts des actes dus,',
    `dans la limite de ${montantEnLettres(engagement)},`,
    `soit ${formatMontant(engagement)} (l'équivalent d'une année de`,
    'loyer), en principal et accessoires.',
    '',
    'Cet engagement est valable pour une durée indéterminée.',
    '',
    'Je reconnais avoir pris connaissance de l\'avant-dernier alinéa de',
    'l\'article 22-1 de la loi du 6 juillet 1989, selon lequel :',
    '',
    '« Lorsque le cautionnement d\'obligations résultant d\'un contrat de',
    'location conclu en application du présent titre ne comporte aucune',
    'indication de durée ou lorsque la durée du cautionnement est',
    'stipulée indéterminée, la caution peut le résilier unilatéralement.',
    'La résiliation prend effet au terme du contrat de location, qu\'il',
    's\'agisse du contrat initial ou d\'un contrat reconduit ou renouvelé',
    'au cours duquel le bailleur reçoit notification de la résiliation. »',
    '',
    'Je reconnais également avoir pris connaissance de l\'article 2297 du',
    'code civil, selon lequel :',
    '',
    '« Si la caution est privée des bénéfices de discussion ou de',
    'division, elle reconnaît ne pouvoir exiger du créancier qu\'il',
    'poursuive d\'abord le débiteur ou qu\'il divise ses poursuites entre',
    'les cautions. À défaut, elle conserve le droit de se prévaloir de',
    'ces bénéfices. »',
    '',
    `[Commune]___________________________________, le ${dateAujourdhui}`,
    '',
    '[ Signez ici ]',
    '[Prénom et nom de la caution]',
  ]

  contenuDocument.value = lignes.join('\n')
  nomFichierAGenerer.value = `Acte_cautionnement_${locataire.nom.replace(/\s+/g, '_')}.pdf`
}

// ---- Bail ----

function ligneDepotGarantie(locataire, loyer) {
  const mult = locataire.caution_multiplicateur
  if (mult > 0) {
    return `Montant du dépôt de garantie : ${formatMontant(loyer * mult)} (${mult} mois de loyer hors charges).`
  }
  return 'Montant du dépôt de garantie : [...]'
}

function construireContenuBail() {
  if (!bienSelectionne.value || !locataireSelectionne.value) return

  const bien = bienSelectionne.value
  const locataire = locataireSelectionne.value
  const loyer = Number.isFinite(parseFloat(bien.loyer_mensuel)) ? parseFloat(bien.loyer_mensuel): 0
  const dateEntree = formatDate(locataire.date_entree)
  const dateAujourdhui = formatDateLettres(new Date())

  const lignes = [
    'CONTRAT LOCATION DE LOGEMENT MEUBLÉ',
    '',
    '(Soumis au titre Ier bis de la loi du 6 juillet 1989 tendant à améliorer',
    'les rapports locatifs et portant modification de la loi n° 86-1290',
    'du 23 décembre 1986)',
    '',
    
    'CHAMP DU CONTRAT TYPE',
    'Le présent contrat type de location est applicable aux locations et',
    'aux colocations de logement meublé constituant la résidence principale',
    'du preneur, dans les conditions prévues par la réglementation en vigueur.',
    'Le régime de droit commun en matière de baux d’habitation est défini',
    'principalement par la loi n° 89-462 du 6 juillet 1989.',
    'Les parties sont également soumises à l’ensemble des dispositions',
    'légales et réglementaires d’ordre public applicables aux baux',
    'd’habitation.',
    '',

    'I. DÉSIGNATION DES PARTIES',
    'Le présent contrat est conclu entre les soussignés :',
    `BAILLEUR`,
    `${username.value}`,
    'Qualité : personne physique',
    'Adresse : [Adresse du bailleur à compléter]__________________________',
    'Adresse électronique : [facultatif]__________________________________',
    'Téléphone : [facultatif]___________________________________________',
    'Ci-après désigné « le bailleur ».',
    '',
    'LOCATAIRE',
    `${locataire.nom}`,
    'Adresse : [Adresse du locataire à compléter]__________________________',
    'Adresse électronique : [facultatif]___________________________________',
    'Téléphone : [facultatif]___________________________________________',
    'Ci-après désigné « le locataire ».',
    'Il a été convenu ce qui suit :',
    '',

    'II. OBJET DU CONTRAT',
    '',
    'Le présent contrat a pour objet la location d’un logement meublé',
    'constituant la résidence principale du locataire.',
    '',

    'A. CONSISTANCE DU LOGEMENT',
    `Localisation du logement : ${adresseComplete(bien)}`,
    'Identifiant fiscal du logement : [À compléter]__________________________',
    'Type d’habitat : [Immeuble collectif / Immeuble individuel]',
    'Régime juridique de l’immeuble : [Monopropriété / Copropriété]',
    'Période de construction : [À compléter]_______________________________',
    'Surface habitable : [À compléter] ___m²',
    'Nombre de pièces principales : [À compléter]___',
    'Autres parties du logement : [À compléter le cas échéant]_______________',
    'Éléments d’équipement du logement : Voir l\'état des lieux.',
    'Modalité de production du chauffage : [Individuelle / Collective]',
    'Modalité de production d’eau chaude sanitaire : [Individuelle / Collective]',
    '',
    'Niveau de performance du logement : [Classe DPE à compléter]',
    '',
    'Rappel des critères de décence énergétique applicables :',
    'En France métropolitaine :',
    '- depuis le 1er janvier 2025 : classe F minimum ;',
    '- à compter du 1er janvier 2028 : classe E minimum ;',
    '- à compter du 1er janvier 2034 : classe D minimum.',
    '',

    'B. DESTINATION DES LOCAUX',
    'Usage d’habitation constituant la résidence principale du locataire.',
    '',

    'C. LOCAUX ET ÉQUIPEMENTS ACCESSOIRES À USAGE PRIVATIF',
    '[Cave, parking, garage, terrasse, jardin, etc. – à compléter le cas échéant]',
    '',

    'D. LOCAUX, PARTIES ET ÉQUIPEMENTS À USAGE COMMUN',
    '[Ascenseur, local poubelle, local vélo, espaces verts, etc. – à compléter]',
    '',

    'E. ÉQUIPEMENTS D’ACCÈS AUX TECHNOLOGIES DE L’INFORMATION',
    '[Modalités de réception de la télévision, raccordement internet, etc.]',
    '',

    'III. DATE DE PRISE D’EFFET ET DURÉE DU CONTRAT',
    '',
    `Date de prise d’effet du contrat : ${dateEntree || '[À compléter]'}`,
    '',
    'Durée du contrat : Indeterminée, sauf résiliation par l’une des parties dans les conditions prévues par la loi.',
    'Durée minimale d’un an.',
    '',
    'À l’exception des locations consenties à un étudiant pour une durée',
    'de neuf mois, les contrats de location de logements meublés sont',
    'reconduits tacitement à leur terme pour une durée d’un an et dans',
    'les mêmes conditions.',
    '',
    'Le locataire peut mettre fin au bail à tout moment après avoir donné',
    'congé dans les conditions prévues par la loi.',
    '',
    'Le bailleur peut mettre fin au bail à son échéance et après avoir',
    'donné congé dans les conditions prévues par la loi.',
    '',

    'IV. CONDITIONS FINANCIÈRES',
    '',
    'A. LOYER',
    '1) Fixation du loyer initial',
    `Montant du loyer mensuel : ${formatMontant(loyer)}`,
    `Soit en lettres : ${montantEnLettres(loyer)}.`,
    '',
    'Le cas échéant, modalités particulières de fixation initiale du loyer',
    'applicables dans certaines zones tendues :',
    'Logement soumis au décret fixant annuellement le montant maximum',
    'd’évolution des loyers à la relocation : [Oui / Non]',
    'Logement soumis au loyer de référence majoré : [Oui / Non]',
    'Montant du loyer de référence : [À compléter]',
    'Montant du loyer de référence majoré : [À compléter]',
    'Complément de loyer : [À compléter le cas échéant]',
    '',
    'Informations relatives au loyer du dernier locataire :',
    '[À compléter le cas échéant]',
    '',
    '2) Modalités de révision',
    'Date de révision : 1 Janvier de chaque année',
    `Trimestre de référence de l’IRL : ${trimestreIRL(locataire.date_entree)}`,
    '',

    'B. CHARGES RÉCUPÉRABLES',
    'Modalité de règlement des charges récupérables :',
    '[Provisions avec régularisation annuelle / Paiement périodique sans',
    'provision / Forfait de charges]',
    '',
    'Montant des provisions ou du forfait de charges : [À compléter]',
    'Modalités de révision du forfait de charges : [À compléter le cas échéant]',
    '',    

    'C. ASSURANCE POUR LE COMPTE DES COLOCATAIRES',
    '[Non applicable / Oui – à compléter le cas échéant (Contrats d’assurance, garanties, etc.)]',
    '',

    'D. MODALITÉS DE PAIEMENT',
    'Périodicité du paiement : mensuelle',
    'Paiement : à échoir',
    'Date ou période de paiement : avant le 10 de chaque mois',
    '',
    `Montant du loyer mensuel : ${formatMontant(loyer)}`,
    `Soit en lettres : ${montantEnLettres(loyer)}.`,
    '',

    'E. RÉÉVALUATION D’UN LOYER MANIFESTEMENT SOUS-ÉVALUÉ',
    '[Sans objet / À compléter le cas échéant]',
    '',
    '',
    '',
    '',

    'F. DÉPENSES ÉNERGÉTIQUES',
    'Montant estimé des dépenses annuelles d’énergie pour un usage standard :',
    '[Montant ou fourchette figurant dans le DPE à compléter]',
    '',
    'Année de référence des prix énergétiques : [À compléter]',
    '',

    'V. TRAVAUX',
    '',
    'A. Travaux d’amélioration ou de mise en conformité',
    'Montant et nature des travaux effectués depuis la fin du dernier',
    'contrat de location ou depuis le dernier renouvellement :',
    '[À compléter le cas échéant]',
    '',
    'B. Majoration du loyer consécutive à des travaux',
    '[À compléter le cas échéant]',
    '',
    'C. Diminution de loyer consécutive à des travaux réalisés par le locataire',
    '[À compléter le cas échéant]',
    '',

    'VI. GARANTIES',
    '',
    ligneDepotGarantie(locataire, loyer),
    '',
    
    'VII. CLAUSE DE SOLIDARITÉ',
    '',
    'En cas de pluralité de locataires, les obligations des locataires',
    'pourront être prévues comme solidaires et indivisibles conformément',
    'aux dispositions du contrat.',
    '[À compléter le cas échéant]',
    '',
    '',
    '',
    '',
    '',
    '',

    'VIII. CLAUSE RÉSOLUTOIRE',
    '',
    'Le présent contrat pourra être résilié de plein droit dans les cas',
    'prévus par la loi, notamment en cas de défaut de paiement du loyer',
    'ou des charges aux termes convenus, de non-versement du dépôt de',
    'garantie, de non-souscription d’une assurance des risques locatifs',
    'ou de non-respect de l’obligation d’user paisiblement des locaux',
    'loués, dans les conditions prévues par la réglementation en vigueur.',
    '',

    'IX. HONORAIRES DE LOCATION',
    '',
    'Cette rubrique est applicable lorsque le contrat est conclu avec',
    'le concours d’une personne mandatée et rémunérée à cette fin.',
    '',
    'Honoraires à la charge du bailleur :',
    '[À compléter le cas échéant]',
    '',
    'Honoraires à la charge du locataire :',
    '[À compléter le cas échéant]',
    '',

    'X. AUTRES CONDITIONS PARTICULIÈRES',
    '',
    '[À définir par les parties]',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',

    'XI. ANNEXES',
    '',
    'Sont annexées et jointes au contrat de location les pièces suivantes :',
    '',
    '- le cas échéant, un extrait du règlement concernant la destination',
    '  de l’immeuble, la jouissance et l’usage des parties privatives',
    '  et communes ;',
    '- un dossier de diagnostic technique comprenant notamment :',
    '  • un diagnostic de performance énergétique (DPE) ;',
    '  • un constat de risque d’exposition au plomb, le cas échéant ;',
    '  • le cas échéant, les documents relatifs à l’amiante ;',
    '  • le cas échéant, les états des installations intérieures',
    '    d’électricité et de gaz ;',
    '  • un état des risques, le cas échéant ;',
    '- une notice d’information relative aux droits et obligations',
    '  des locataires et des bailleurs ;',
    '- un état des lieux ;',
    '- un inventaire et un état détaillé du mobilier ;',
    '- le cas échéant, une autorisation préalable de mise en location ;',
    '- le cas échéant, les références aux loyers habituellement constatés',
    '  dans le voisinage pour des logements comparables.',
    '',

    'SIGNATURES',
    '',
    `Fait le ${dateAujourdhui}, à [Lieu]`,
    '',
    'Signature du bailleur',
    '',
    '',
    '',
    'Signature du locataire',
    '',
    '',
  ]

  contenuDocument.value = lignes.join('\n')

  nomFichierAGenerer.value =
    `Bail_${locataire.nom.replace(/\s+/g, '_')}.pdf`
}
// ---- Construction automatique selon le document actif ----

function construireContenuDefaut() {
  contenuDocument.value = ''
  erreur.value = null

  if (typeDocument.value === 'quittance' && paiementId.value) construireContenuQuittance()
  else if (typeDocument.value === 'avenant' && historiqueId.value) construireContenuAvenant()
  else if (typeDocument.value === 'releve_annuel' && anneeSelectionnee.value) construireContenuReleve()
  else if (typeDocument.value === 'acte_cautionnement' && locataireSelectionne.value) construireContenuActeCautionnement()
  else if (typeDocument.value === 'bail' && locataireSelectionne.value) construireContenuBail()
}

function construireDocument() {
  construireContenuDefaut()

  if (contenuDocument.value) {
    const sauvegarde = localStorage.getItem(CLE_STOCKAGE_PREFIX + cleDocument())
    if (sauvegarde !== null) {
      contenuDocument.value = sauvegarde
    }
  }
}

function reinitialiserContenu() {
  localStorage.removeItem(CLE_STOCKAGE_PREFIX + cleDocument())
  construireContenuDefaut()
}

watch(contenuDocument, (val) => {
  if (val) {
    localStorage.setItem(CLE_STOCKAGE_PREFIX + cleDocument(), val)
  }
})

watch([typeDocument, bienId, locataireId, paiementId, historiqueId, anneeSelectionnee], construireDocument)

// ---- Génération PDF (commune à tous les documents) ----

function telechargerPdf() {
  erreur.value = null
  if (!contenuDocument.value.trim()) {
    erreur.value = "Le document est vide."
    return
  }

  try {
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const vert = [46, 204, 113]
    const margeGauche = 26
    const largeurUtile = pageWidth - margeGauche - 20
    let y = 28

    function ajouterBandeVerte() {
      doc.setFillColor(...vert)
      doc.rect(0, 0, 4, pageHeight, 'F')
    }

    function ajouterPiedDePage() {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...vert)
      doc.text('Généré avec VRENT', pageWidth - 20, pageHeight - 10, { align: 'right' })
    }

    function verifierSautDePage(hauteurNecessaire = 10) {
      if (y + hauteurNecessaire > pageHeight - 20) {
        ajouterPiedDePage()
        doc.addPage()
        ajouterBandeVerte()
        y = 28
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(11)
        doc.setTextColor(33, 37, 41)
      }
    }

    ajouterBandeVerte()

    const lignes = contenuDocument.value.split('\n')

    lignes.forEach((ligne, index) => {
      if (index === 0) {
        verifierSautDePage(30)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(20)
        doc.setTextColor(...vert)
        doc.text(ligne, pageWidth / 2, y, { align: 'center' })
        y += 6
        doc.setDrawColor(...vert)
        doc.setLineWidth(0.6)
        doc.line(pageWidth / 2 - 30, y, pageWidth / 2 + 30, y)
        y += 14
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(11)
        doc.setTextColor(33, 37, 41)
        return
      }

      if (ligne.trim() === '') {
        verifierSautDePage(7)
        y += 7
        return
      }

      const morceaux = doc.splitTextToSize(ligne, largeurUtile)
      const hauteur = 7 * morceaux.length
      verifierSautDePage(hauteur)
      doc.text(morceaux, margeGauche, y)
      y += hauteur
    })

    ajouterPiedDePage()
    doc.save(nomFichierAGenerer.value)
    showModal.value = false
  } catch (err) {
    console.error(err)
    erreur.value = "Une erreur est survenue lors de la génération du PDF."
  }
}
</script>

<template>
  <div class="type-menu">
    <button
      v-for="t in TYPES_DOCUMENTS"
      :key="t.value"
      type="button"
      :class="['type-item', { indisponible: !t.disponible }]"
      :disabled="!t.disponible"
      @click="ouvrirDocument(t.value)"
    >
      {{ t.label }}
      <span v-if="!t.disponible" class="badge-bientot">Bientôt disponible</span>
    </button>
  </div>

  <Modal :show="showModal" :title="titreModal" @close="showModal = false">
    <div class="form-stack">
      <label v-if="typeDocument !== 'etat_lieux'" class="field">Bien
        <select v-model="bienId" @change="reinitialiserSelectionBien">
          <option value="" disabled>Sélectionner un bien</option>
          <option v-for="b in biens" :key="b.id" :value="b.id">
            {{ b.adresse }}, {{ b.ville }}<template v-if="b.informations_supplementaires"> ({{ b.informations_supplementaires }})</template>
          </option>
        </select>
      </label>

      <label v-if="typeDocument !== 'etat_lieux' && bienSelectionne" class="field">Locataire
        <select v-model="locataireId" @change="reinitialiserSelectionLocataire">
          <option value="" disabled>Sélectionner un locataire</option>
          <option v-for="l in bienSelectionne.locataires" :key="l.id" :value="l.id">{{ l.nom }}</option>
        </select>
      </label>

      <template v-if="typeDocument === 'quittance'">
        <label v-if="locataireSelectionne" class="field">Mois payé
          <select v-model="paiementId">
            <option value="" disabled>Sélectionner un mois</option>
            <option v-for="p in paiementsPayes" :key="p.id" :value="p.id">{{ labelMois(p.mois) }} — {{ formatMontant(p.montant) }}</option>
          </select>
        </label>
        <p v-if="locataireSelectionne && paiementsPayes.length === 0" class="empty-text">
          Aucun mois payé pour ce locataire.
        </p>
      </template>

      <template v-if="typeDocument === 'avenant'">
        <label v-if="locataireSelectionne" class="field">Augmentation concernée
          <select v-model="historiqueId">
            <option value="" disabled>Sélectionner une augmentation</option>
            <option v-for="h in augmentationsDisponibles" :key="h.id" :value="h.id">
              {{ formatMontant(h.ancienMontant) }} → {{ formatMontant(h.montant) }} au {{ formatDate(h.date_effet) }}
            </option>
          </select>
        </label>
        <p v-if="locataireSelectionne && augmentationsDisponibles.length === 0" class="empty-text">
          Aucune augmentation enregistrée pour ce bien (ajoute-en une depuis "Informations du bien").
        </p>
      </template>

      <template v-if="typeDocument === 'releve_annuel'">
        <label v-if="locataireSelectionne" class="field">Année
          <select v-model="anneeSelectionnee">
            <option value="" disabled>Sélectionner une année</option>
            <option v-for="a in anneesDisponibles" :key="a" :value="a">{{ a }}</option>
          </select>
        </label>
      </template>

      <template v-if="typeDocument === 'acte_cautionnement' && locataireSelectionne">
        <p class="info-text">
          L'acte de cautionnement est prérempli avec les informations du locataire et du logement.
          Les informations concernant la caution restent à compléter avant téléchargement.
        </p>
        <p v-if="bienSelectionne && !bienSelectionne.loyer_mensuel" class="empty-text">
          Attention : le loyer mensuel de ce bien n'est pas renseigné.
        </p>
      </template>

      <template v-if="typeDocument === 'bail' && locataireSelectionne">
        <p class="info-text">
          Le bail est prérempli avec les informations connues (parties, logement, loyer, dépôt de garantie).
          Les autres mentions obligatoires (surface, DPE, clauses spécifiques...) restent à compléter avant signature.
        </p>
      </template>

      <div v-if="contenuDocument" class="apercu-bloc">
        <div class="apercu-header">
          <p class="apercu-titre">Aperçu — modifiable avant téléchargement</p>
          <button type="button" class="btn-reinitialiser" @click="reinitialiserContenu">Réinitialiser</button>
        </div>
        <textarea v-model="contenuDocument" class="apercu-textarea"></textarea>
      </div>

      <button v-if="contenuDocument" type="button" class="btn-primary" @click="telechargerPdf">
        Télécharger le PDF
      </button>

      <template v-if="typeDocument === 'etat_lieux'">
        <p class="info-text">
          Ce document est à remplir directement avec les locataires lors de la remise des clés
          ou lors de la sortie des locataires du logement.
        </p>
        <iframe :src="urlEtatDesLieux" class="pdf-preview" title="Aperçu de l'état des lieux"></iframe>
        <a :href="urlEtatDesLieux" download="Etat_des_lieux.pdf" class="btn-primary btn-download">
          Enregistrer le PDF
        </a>
      </template>

      <p v-if="erreur" class="error-text">{{ erreur }}</p>
    </div>
  </Modal>
</template>

<style scoped>
.type-menu { display: flex; flex-direction: column; gap: 4px; }
.type-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: transparent;
  color: var(--text);
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  border: 1px solid transparent;
  width: 100%;
}
.type-item:hover:not(:disabled) { background: var(--bg); opacity: 1; }
.type-item.indisponible { color: var(--text-muted); cursor: default; }
.badge-bientot {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
  background: var(--bg);
  padding: 2px 8px;
  border-radius: 999px;
}
.form-stack { display: flex; flex-direction: column; gap: 14px; width: 340px; margin: 0 auto; }
.field { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: var(--text-muted); font-weight: 500; }
.info-text { margin: 0; padding: 10px 12px; border-radius: 8px; background: var(--bg); color: var(--text-muted); font-size: 13px; line-height: 1.5; }
.apercu-bloc { display: flex; flex-direction: column; gap: 6px; }
.apercu-titre { font-size: 12px; color: var(--text-muted); font-weight: 600; margin: 0; }
.apercu-header { display: flex; justify-content: space-between; align-items: center; }
.btn-reinitialiser {
  background: transparent;
  color: var(--text-muted);
  font-size: 12px;
  padding: 4px 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
}
.btn-reinitialiser:hover { background: var(--bg); opacity: 1; color: var(--text); }
.apercu-textarea {
  width: 100%;
  min-height: 320px;
  padding: 24px;
  box-sizing: border-box;
  font-family: 'Poppins', sans-serif;
  font-size: 13px;
  line-height: 1.7;
  background: white;
  color: #212529;
  border: 1px solid var(--border);
  border-radius: 8px;
  resize: vertical;
}
.btn-primary { background: var(--primary); color: white; padding: 10px; border-radius: 8px; font-weight: 600; margin-top: 4px; border: none; transition: background 0.2s; }
.btn-primary:hover { background: var(--primary-dark); opacity: 1; }
.error-text { color: var(--danger); font-size: 13px; margin: 0; }
.empty-text { color: var(--text-muted); font-size: 13px; margin: 0; }
.pdf-preview {
  width: 100%;
  height: 400px;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.btn-download {
  display: block;
  text-align: center;
  text-decoration: none;
}
</style>