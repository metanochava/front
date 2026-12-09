<template>
  <s-card flat bordered class="paciente-header q-mb-sm">
    <div class="row items-center no-wrap q-px-md q-py-sm">

      <!-- IDENTIDADE: foto + nome, com o NID logo por baixo (mesma altura da foto).
           Foto, nome e NID abrem o view_paciente deste paciente. -->
      <component
        :is="canOpenPatient ? 'router-link' : 'div'"
        v-bind="canOpenPatient ? { to: viewRoute } : {}"
        class="row items-center no-wrap identity"
        :class="{ 'identity--link': canOpenPatient }"
      >
        <q-avatar size="44px" color="primary" text-color="white" class="q-mr-md">
          <img v-if="photoUrl" :src="photoUrl" :alt="name">
          <span v-else>{{ initials }}</span>
        </q-avatar>

        <div class="identity-text">
          <div class="name ellipsis">{{ name || '—' }}</div>
          <div class="meta ellipsis">
            <span class="nid">
              <q-icon name="tag" size="13px" />
              {{ row?.nid || '—' }}
            </span>
            <template v-if="metaLine">
              <span class="sep">·</span>{{ metaLine }}
            </template>
          </div>
        </div>

        <q-badge v-if="statusLabel" :color="statusColor" class="q-ml-md gt-xs status-badge">
          {{ statusLabel }}
        </q-badge>

        <q-icon v-if="row?.clinical_alert" name="warning" color="negative" size="22px" class="q-ml-sm">
          <s-tooltip>{{ row.clinical_alert }}</s-tooltip>
        </q-icon>

        <s-tooltip v-if="canOpenPatient">{{ tdc('View patient') }}</s-tooltip>
      </component>

      <q-space />

      <!-- ACÇÕES CLÍNICAS (só ícones, para nunca aumentar a altura) -->
      <div class="row items-center no-wrap gt-sm actions">
        <s-btn
          v-for="action in actions"
          :key="action.icon"
          flat round dense
          :icon="action.icon"
          :color="action.color"
          :to="action.startService ? undefined : action.to"
          :disable="!pacienteId"
          @click="action.startService && startAttendance()"
        >
          <s-tooltip>{{ action.label }}</s-tooltip>
        </s-btn>
      </div>

      <q-separator v-if="actions.length" vertical inset class="q-mx-sm gt-sm" />

      <!-- Record vital signs of this patient (same dialog as the dashboards) -->
      <s-btn
        v-if="User.can('add_dadovital')"
        flat round dense
        icon="monitor_heart"
        color="negative"
        :disable="!pacienteId"
        data-test="patient-header-vital-signs"
        @click="showVitalsDialog = true"
      >
        <s-tooltip>{{ tdc('Record vital signs') }}</s-tooltip>
      </s-btn>

      <s-btn v-if="User.can('add_agenda')" flat round dense icon="event" color="primary" :disable="!pacienteId" @click="showAgendaDialog = true">
        <s-tooltip>{{ tdc('Appointment Schedule') }}</s-tooltip>
      </s-btn>

      <!-- Enter exam results of this patient (record_result_itempedidoexamemedico) -->
      <s-btn
        v-if="User.can('record_result_itempedidoexamemedico')"
        flat round dense
        icon="science"
        color="deep-orange"
        :disable="!pacienteId"
        data-test="patient-header-enter-results"
        @click="resultEntry?.trigger(pacienteId, name)"
      >
        <s-tooltip>{{ tdc('Enter results: click for the latest exam request, double click to choose') }}</s-tooltip>
      </s-btn>

      <s-btn flat round dense icon="more_vert" :disable="!pacienteId">
        <q-menu auto-close>
          <q-list style="min-width: 200px">
            <q-item v-if="User.can('change_paciente')" clickable :to="{ name: 'change_paciente', params: { id: pacienteId } }">
              <q-item-section avatar><q-icon name="edit" color="primary" /></q-item-section>
              <q-item-section>{{ tdc('Edit Data') }}</q-item-section>
            </q-item>

            <q-item v-if="User.can('pdf_paciente')" clickable @click="Paciente.getPdf(pacienteId)">
              <q-item-section avatar><q-icon name="picture_as_pdf" color="red-7" /></q-item-section>
              <q-item-section>{{ tdc('Patient card (PDF)') }}</q-item-section>
            </q-item>

            <!-- Same clinical shortcuts as the toolbar, for narrow screens -->
            <q-separator v-if="actions.length" class="lt-md" />
            <q-item
              v-for="action in actions"
              :key="action.icon"
              clickable
              class="lt-md"
              :to="action.startService ? undefined : action.to"
              @click="action.startService && startAttendance()"
            >
              <q-item-section avatar><q-icon :name="action.icon" :color="action.color" /></q-item-section>
              <q-item-section>{{ action.label }}</q-item-section>
            </q-item>

            <q-separator />
            <q-item clickable @click="router.back()">
              <q-item-section avatar><q-icon name="arrow_back" color="grey-7" /></q-item-section>
              <q-item-section>{{ tdc('Back') }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </s-btn>
    </div>

    <vital-signs-dialog
      v-if="pacienteId"
      v-model="showVitalsDialog"
      :patient-id="pacienteId"
      @saved="showVitalsDialog = false"
    />

    <result-entry-dialog ref="resultEntry" />

    <agenda-consulta-dialog
      v-model="showAgendaDialog"
      :paciente-id="pacienteId"
      :paciente-label="name"
    />

    <!-- "Patient card (PDF)" above calls Paciente.getPdf(), which sets
         Paciente.showPdf - but this header is reused across 20+ pages, each
         with its own store's <s-pdf-render> (Consulta, Receita, ...), so
         nothing was ever listening to Paciente.showPdf. Owning the viewer
         here fixes it everywhere at once. -->
    <s-pdf-render
      v-model="Paciente.showPdf"
      :src="Paciente.pdf"
      :title="tdc('Patient card')"
    />
  </s-card>
</template>

<script setup>
import { statusColor as statusTone } from 'quasar_resaas'
import { computed, onMounted, watch, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePacienteStore } from './pacienteStore'
import AgendaConsultaDialog from './../components/AgendaConsultaDialog.vue'
import ResultEntryDialog from './../components/ResultEntryDialog.vue'
import VitalSignsDialog from './../components/VitalSignsDialog.vue'

import { tdc, displayValue, useUserStore, HTTPAuth, url } from 'quasar_resaas'

const route = useRoute()
const router = useRouter()

// A page whose route :id is NOT the patient (e.g. change_consulta/:id is the
// consultation) passes the patient here; without it the header keeps using
// the route id or the current patient.
const props = defineProps({
  patientId: { type: [String, Number], default: null }
})

const Paciente = usePacienteStore()
const showAgendaDialog = ref(false)
const resultEntry = ref(null)
const showVitalsDialog = ref(false)
const User = useUserStore()

const row = computed(() => Paciente.row)
const person = computed(() => row.value?.person_data)
const pacienteId = computed(() => row.value?.id || null)
const viewRoute = computed(() => ({ name: 'view_paciente', params: { id: pacienteId.value } }))

const name = computed(() => person.value?.full_name || row.value?.person?.label || '')
const photoUrl = computed(() => person.value?.photo?.url || null)
const initials = computed(() =>
  String(name.value).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'
)

// "36 years · Masculine" - only what is actually known.
const metaLine = computed(() => {
  const age = person.value?.age
  const gender = displayValue(person.value?.gender)

  return [
    age !== null && age !== undefined ? `${age} ${tdc('years')}` : '',
    gender ? tdc(gender) : ''
  ].filter(Boolean).join(' · ')
})

const statusLabel = computed(() => {
  const label = displayValue(row.value?.status)
  return label ? tdc(label) : ''
})
const statusColor = computed(() => statusTone(row.value?.status))

// Shortcuts to the clinical documents of THIS patient (the id used to be
// read from the store root, where it does not exist - the row holds it).
// Each shortcut is shown only when the user may open its page: the permission
// is the route's own meta.requiredRole (the same the router guard checks), so
// the button and the page never disagree. UX only - the backend checks again.
const canOpenRoute = (to) => {
  const required = router.resolve(to)?.meta?.requiredRole
  return !required || User.can(required)
}
const canOpenPatient = computed(() => !!pacienteId.value && User.can('view_paciente'))

// the Consultation shortcut: the patient's appointment today moves to attendance
// when it is waiting (the server decides; nothing to do otherwise), then the consultation opens
async function startAttendance() {
  try {
    await HTTPAuth.post(url({ type: 'u', url: 'health/agendas/start_service/' }), { paciente: pacienteId.value })
  } catch {
    // the alert funnel (HTTPAuth interceptor) shows a refusal; the consultation still opens
  }
  router.push({ name: 'add_consulta', params: { id: pacienteId.value } })
}

const actions = computed(() => {
  const params = { id: pacienteId.value }

  return [
    // Each shortcut has the colour the rest of the program gives the same
    // subject (the health dashboard, DashBoarde.vue): consultations positive,
    // exam requests warning, prescriptions info, certificates accent,
    // transfers secondary; results, reports and summaries keep their own.
    { icon: 'health_and_safety', color: 'positive', label: tdc('Consultation'), to: { name: 'add_consulta', params }, startService: true },
    { icon: 'medication', color: 'info', label: tdc('Prescription'), to: { name: 'add_receitamedica', params } },
    { icon: 'assignment', color: 'accent', label: tdc('Certificate'), to: { name: 'add_atestadomedico', params } },
    { icon: 'swap_horiz', color: 'secondary', label: tdc('Transfer Referral'), to: { name: 'add_guiatransferencia', params } },
    { icon: 'science', color: 'warning', label: tdc('Exam Requests'), to: { name: 'add_pedidoexamemedico', params } },
    { icon: 'bar_chart', color: 'cyan-8', label: tdc('Results'), to: { name: 'list_resultadopedidoexamemedico', params } },
    { icon: 'description', color: 'blue-grey', label: tdc('Report'), to: { name: 'add_relatoriomedico', params } },
    { icon: 'summarize', color: 'deep-purple', label: tdc('Clinical summary'), to: { name: 'add_clinicalsummary', params } }
  ].filter(action => canOpenRoute(action.to))
})

async function load(id) {
  if (!id) {
    Paciente.resetForm?.()
    return
  }

  // avoid duplicate requests when the row is already the one being viewed
  // (not when it is only a snapshot restored from storage after F5)
  if (String(Paciente.row?.id) === String(id) && !Paciente.persistRestored?.('row')) {
    Paciente.form = Paciente.row
    return
  }

  Paciente.row = await Paciente.getById(id)
}

async function init() {
  await Paciente.init()

  await load(props.patientId || route.params.id || Paciente?.row?.id)
}

watch(() => props.patientId, (id) => { if (id) load(id) })

watch(
  () => route.params,
  async (params) => {
    if (!params || props.patientId) return

    await load(params.id)
  },
  { immediate: false } // init already handles the first load
)

onMounted(init)
</script>

<style scoped>
.paciente-header .identity {
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.paciente-header .identity--link {
  cursor: pointer;
}
.paciente-header .identity--link:hover .name {
  color: var(--q-primary);
}
.identity-text {
  min-width: 0;
  line-height: 1.2;
}
.identity-text .name {
  font-size: 15px;
  font-weight: 700;
  max-width: 320px;
}
.identity-text .meta {
  font-size: 12px;
  opacity: .7;
  max-width: 320px;
}
.identity-text .nid {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-weight: 600;
  letter-spacing: .02em;
}
.identity-text .sep {
  margin: 0 6px;
}
.status-badge {
  padding: 3px 8px;
  font-weight: 600;
}
</style>
