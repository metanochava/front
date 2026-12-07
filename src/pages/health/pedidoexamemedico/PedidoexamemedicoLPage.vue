
<template>
  <q-page class="q-pa-sm">
    <s-auto-crud
      :app="app" :model="model"
      :ignoreFields="['created_at','updated_at', 'created_by', 'updated_by', 'deleted_at']"
      :row-editable="canEditRow"
    />
  </q-page>
</template>

<script setup>


import { ref, onMounted} from 'vue'
import { useUserStore } from 'quasar_resaas'
import { canEditDocument } from '../components/documentEditPolicy'

const app = ref('health')
const model = ref('Pedidoexamemedico')

// Edit only for the author, within 24 h (the backend enforces it too)
const User = useUserStore()
const canEditRow = (row) => canEditDocument(row, User.data?.id)

onMounted(async () => {

})
</script>


