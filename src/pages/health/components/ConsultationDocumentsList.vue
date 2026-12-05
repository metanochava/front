<template>
  <div>
    <div v-if="loading" class="flex flex-center q-pa-lg">
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="40px" />
    </div>

    <div v-else-if="!visibleSections.length" class="text-caption text-grey-6 q-pa-md text-center" data-test="no-documents">
      {{ tdc('No document linked to this consultation') }}
    </div>

    <div v-else>
      <div v-for="section in visibleSections" :key="section.key" class="q-mb-md" :data-test="`documents-${section.key}`">
        <div class="text-subtitle2 q-mb-xs">
          <q-icon :name="section.icon" class="q-mr-xs" />
          {{ tdc(section.label) }} ({{ section.rows.length }})
        </div>
        <q-list bordered separator dense>
          <q-item v-for="row in section.rows" :key="row.id">
            <q-item-section>
              <q-item-label>{{ formatDate(row.created_at) }}</q-item-label>
              <q-item-label caption>{{ authorOf(row) }}</q-item-label>
            </q-item-section>
            <q-item-section side class="row no-wrap items-center">
              <s-btn
                flat round dense color="primary" icon="picture_as_pdf"
                :loading="opening === row.id"
                :data-test="`document-pdf-${section.key}`"
                @click="openPdf(section, row)"
              >
                <s-tooltip>{{ tdc('PDF') }}</s-tooltip>
              </s-btn>
              <s-btn
                flat round dense color="primary" icon="print"
                :data-test="`document-reprint-${section.key}`"
                @click="openReprint(section, row)"
              >
                <s-tooltip>{{ tdc('Reprint') }}</s-tooltip>
              </s-btn>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </div>

    <div v-if="errorMsg" class="text-negative text-caption q-mt-sm">{{ errorMsg }}</div>

    <s-pdf-render v-model="showPdf" :src="pdfSrc" :title="pdfTitle" />

    <!-- the same document with another date next to the signature -->
    <ReprintDialog v-model="reprint.open" :store="reprint.store" :item="reprint.item" />
  </div>
</template>

<script setup>
// Everything linked to one consultation (prescriptions, certificates,
// referrals, medical reports, exam requests), each with its PDF. Reads the
// existing list endpoints filtered by ?consulta=<id> (BaseAPIView's automatic
// filters); a section is asked for only with its list permission - the
// backend checks that permission again (UX only here). Used by
// ConsultationDocumentsDialog and the consultation page (ConsultaVPage).
import { ref, computed, watch, reactive } from 'vue'
import { tdc, url, HTTPAuth, errorMessage, rawValue, useUserStore } from 'quasar_resaas'
import ReprintDialog from './ReprintDialog.vue'

import { useReceitamedicaStore } from '../receitamedica/receitamedicaStore'
import { useAtestadomedicoStore } from '../atestadomedico/atestadomedicoStore'
import { useGuiatransferenciaStore } from '../guiatransferencia/guiatransferenciaStore'
import { useRelatoriomedicoStore } from '../relatoriomedico/relatoriomedicoStore'
import { useClinicalsummaryStore } from '../clinicalsummary/clinicalsummaryStore'
import { usePedidoexamemedicoStore } from '../pedidoexamemedico/pedidoexamemedicoStore'

const props = defineProps({
  consultaId: { type: String, default: null },
})

const User = useUserStore()

const DOCUMENT_SECTIONS = [
  { key: 'receitamedica', label: 'Prescriptions', icon: 'medication', endpoint: 'health/receitamedicas/', store: useReceitamedicaStore },
  { key: 'atestadomedico', label: 'Medical certificates', icon: 'description', endpoint: 'health/atestadomedicos/', store: useAtestadomedicoStore },
  { key: 'guiatransferencia', label: 'Referrals', icon: 'forward_to_inbox', endpoint: 'health/guiatransferencias/', store: useGuiatransferenciaStore },
  { key: 'relatoriomedico', label: 'Medical reports', icon: 'summarize', endpoint: 'health/relatoriomedicos/', store: useRelatoriomedicoStore },
  { key: 'clinicalsummary', label: 'Clinical summaries', icon: 'summarize', endpoint: 'health/clinicalsummaries/', store: useClinicalsummaryStore },
  { key: 'pedidoexamemedico', label: 'Exam requests', icon: 'biotech', endpoint: 'health/pedidoexamemedicos/', store: usePedidoexamemedicoStore },
]

const sections = ref([])
const loading = ref(false)
const errorMsg = ref('')
const opening = ref(null)

const showPdf = ref(false)
const pdfSrc = ref(null)
const pdfTitle = ref('')

const visibleSections = computed(() => sections.value.filter(s => s.rows.length))

function formatDate (value) {
  return ds(value) || '—'
}

function authorOf (row) {
  return row.employee?.label || row.medico?.label || row.created_by?.label || ''
}

async function load () {
  errorMsg.value = ''
  sections.value = []
  if (!props.consultaId) return

  loading.value = true
  try {
    const allowed = DOCUMENT_SECTIONS.filter(s => User.can(`list_${s.key}`))
    sections.value = await Promise.all(allowed.map(async (section) => {
      try {
        const { data } = await HTTPAuth.get(url({
          type: 'u', url: section.endpoint, params: { consulta: props.consultaId, page_size: 100 },
        }))
        return { ...section, rows: Array.isArray(data) ? data : (data?.results || []) }
      } catch {
        // a section the backend refuses (e.g. 403) is simply left out
        return { ...section, rows: [] }
      }
    }))
  } catch (e) {
    errorMsg.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

// params: { date } of a reprint (the date next to the signature)
async function openPdf (section, row, params = null) {
  opening.value = row.id
  try {
    const store = section.store()
    await store.getPdf(rawValue(row.id), params)
    store.showPdf = false
    pdfSrc.value = store.pdf
    pdfTitle.value = tdc(section.label)
    showPdf.value = true
  } catch (e) {
    errorMsg.value = errorMessage(e)
  } finally {
    opening.value = null
  }
}

// the reprint dialog prints through openPdf (this list's own PDF viewer)
const reprint = reactive({ open: false, item: null, store: { getPdf: async () => {} } })

function openReprint (section, row) {
  reprint.item = { ...row, id: rawValue(row.id) }
  reprint.store = { getPdf: (id, params) => openPdf(section, row, params) }
  reprint.open = true
}

watch(() => props.consultaId, (id) => { if (id) load() }, { immediate: true })

defineExpose({ reload: load })
</script>
