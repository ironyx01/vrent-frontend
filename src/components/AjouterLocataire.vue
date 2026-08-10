<script setup>
import { ref } from 'vue'
import api from '../services/api'

const props = defineProps({
  bienId: { type: Number, required: true },
})

const emit = defineEmits(['locataire-ajoute'])

const nom = ref('')
const dateEntree = ref('')
const email = ref('')
const telephone = ref('')
const garantNom = ref('')
const garantEmail = ref('')
const garantTelephone = ref('')
const erreur = ref(null)

async function handleSubmit() {
  erreur.value = null
  try {
    await api.post('locataires/', {
      bien: props.bienId,
      nom: nom.value,
      date_entree: dateEntree.value,
      email: email.value,
      telephone: telephone.value,
      garant_nom: garantNom.value,
      garant_email: garantEmail.value,
      garant_telephone: garantTelephone.value,
    })
    nom.value = ''
    dateEntree.value = ''
    email.value = ''
    telephone.value = ''
    garantNom.value = ''
    garantEmail.value = ''
    garantTelephone.value = ''
    emit('locataire-ajoute')
  } catch (err) {
    erreur.value = "Erreur lors de l'ajout du locataire."
  }
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <fieldset>
      <legend>Locataire</legend>
      <input v-model="nom" type="text" placeholder="Nom du locataire" required />
      <input v-model="dateEntree" type="date" required />
      <input v-model="email" type="email" placeholder="Email" />
      <input v-model="telephone" type="tel" placeholder="Téléphone" />
    </fieldset>

    <fieldset>
      <legend>Garant (optionnel)</legend>
      <input v-model="garantNom" type="text" placeholder="Nom du garant" />
      <input v-model="garantEmail" type="email" placeholder="Email du garant" />
      <input v-model="garantTelephone" type="tel" placeholder="Téléphone du garant" />
    </fieldset>

    <button type="submit">Ajouter le locataire</button>
    <p v-if="erreur">{{ erreur }}</p>
  </form>
</template>