<template>
  <q-page class="q-pa-sm">
    <div class="row items-center q-mb-sm">
      <s-btn flat round dense icon="arrow_back" data-test="back" @click="router.back()">
        <s-tooltip>{{ tdc('Back') }}</s-tooltip>
      </s-btn>
      <div class="text-h6 q-ml-xs">{{ tdc('Consultation documents') }}</div>
    </div>

    <s-card flat bordered>
      <q-card-section class="q-pa-md">
        <!-- the same list as the consultation page: each section only with its list permission (backend checks again) -->
        <ConsultationDocumentsList :consulta-id="consultaId" />
      </q-card-section>
    </s-card>
  </q-page>
</template>

<script setup>
// Reception: the documents made for a completed consultation, opened from the
// reception queue (dashboard row action "consulta_documents", saude/dashboard.py).
// The route param is the consultation id; the list is the shared
// ConsultationDocumentsList (GET <doc>/?consulta=<id>, per-document permissions).
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { tdc } from 'quasar_resaas'

import ConsultationDocumentsList from './../components/ConsultationDocumentsList.vue'

const route = useRoute()
const router = useRouter()

const consultaId = computed(() => String(route.params.id || ''))
</script>
