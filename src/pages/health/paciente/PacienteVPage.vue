<template>
  <q-page class="q-pa-sm paciente-view">
    <PacienteHeader />

    <div v-if="Paciente.loading" class="flex flex-center q-pa-xl">
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
    </div>

    <div v-else>

      <!-- ALERTA CLÍNICO -->
      <q-banner
        v-if="Paciente.row?.clinical_alert"
        rounded
        class="bg-negative text-white q-mb-md"
      >
        <template #avatar>
          <q-icon name="warning" />
        </template>
        <div class="text-weight-bold">{{ tdc('Clinical alert') }}</div>
        <div class="pre-line">{{ Paciente.row.clinical_alert }}</div>
      </q-banner>


      <!-- ============== TABS (same layout as view_employee) ============== -->
      <s-card class="q-mt-md">
        <q-tabs
          v-model="tab"
          dense
          align="left"
          active-color="primary"
          indicator-color="primary"
        >
          <q-tab name="personal" :label="tdc('Personal')" />
          <q-tab name="patient" :label="tdc('Patient data')" />
          <q-tab name="clinical" :label="tdc('Clinical summary')" />
          <q-tab name="consultations" :label="tdc('Consultations')" />
          <q-tab name="appointments" :label="tdc('Appointments')" />
          <q-tab name="timeline" :label="tdc('Timeline')" />
        </q-tabs>

        <q-separator />

        <q-tab-panels v-model="tab" animated>

          <!-- PERSONAL: shared person profile -->
          <q-tab-panel name="personal" class="q-pa-md">
            <s-person-profile v-if="Paciente.row?.person_data" :person="Paciente.row.person_data" />
          </q-tab-panel>

          <!-- PATIENT DATA -->
          <q-tab-panel name="patient" class="q-pa-md">
            <s-card flat bordered class="patient-data">
              <q-card-section class="section-title row items-center no-wrap">
                <q-icon name="medical_information" size="20px" />
                {{ tdc('Patient data') }}
                <q-space />
                <!-- patient portal access, on the right of the card header (UX only:
                     the backend enforces grant_portal_access_paciente) -->
                <div v-if="User.can('grant_portal_access_paciente')" class="row items-center no-wrap q-gutter-sm" data-test="portal-access">
                  <q-badge :color="Paciente.row?.portal_access ? 'positive' : 'grey-6'"
                           :label="tdc(Paciente.row?.portal_access ? 'Patient portal active' : 'No patient portal access')" />
                  <s-btn v-if="!Paciente.row?.portal_access" dense flat no-caps color="primary" icon="key"
                         :label="tdc('Grant portal access')" :loading="portalBusy" @click="grantPortal" />
                  <s-btn v-else dense flat no-caps color="negative" icon="key_off"
                         :label="tdc('Revoke portal access')" :loading="portalBusy" @click="revokePortal" />
                </div>
              </q-card-section>
              <q-separator />

              <!-- two columns from sm up (one on a phone) -->
              <q-list class="patient-data__list row">
                <q-item v-for="item in patientFacts" :key="item.label" dense class="patient-data__item col-12 col-sm-6">
                  <q-item-section avatar class="patient-data__icon">
                    <q-icon :name="item.icon" size="18px" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label caption class="patient-data__label">{{ item.label }}</q-item-label>
                    <q-item-label>
                      <q-badge v-if="item.badge" :color="item.badge" class="q-pa-xs">{{ item.value }}</q-badge>
                      <span v-else :class="{ 'text-grey-6': !item.value }">{{ item.value || '—' }}</span>
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>

              <template v-if="patientNotes.length">
                <q-separator />
                <q-card-section class="column q-gutter-y-md">
                  <div v-for="note in patientNotes" :key="note.label" class="patient-note" :class="note.tone">
                    <div class="patient-note__label">
                      <q-icon :name="note.icon" size="16px" /> {{ note.label }}
                    </div>
                    <div class="pre-line">{{ note.value }}</div>
                  </div>
                </q-card-section>
              </template>
            </s-card>
          </q-tab-panel>

          <!-- CLINICAL SUMMARY -->
          <q-tab-panel name="clinical" class="q-pa-md">
            <div class="row q-col-gutter-md">
              <div class="col-12 col-md-6 q-gutter-md">
            <!-- ALERGIAS: managed in place (ClinicalListCard) -->
            <ClinicalListCard
              title="Allergies" add-label="Add allergy" empty-text="No allergy recorded"
              icon="warning" color="negative" highlight
              model="alergiacorrente" endpoint="health/alergiacorrentes" :paciente-id="route.params.id"
            />

            <!-- ÚLTIMOS SINAIS VITAIS -->
            <s-card flat bordered>
              <q-card-section class="row items-center">
                <q-icon name="monitor_heart" color="primary" class="q-mr-xs" />
                <div class="text-subtitle2 text-weight-medium">{{ tdc('Latest Vital Signs') }}</div>
                <q-space />
                <!-- UX only: the backend enforces lab_evolution_paciente -->
                <s-btn
                  v-if="User.can('lab_evolution_paciente')"
                  flat dense round size="sm" icon="show_chart"
                  data-test="open-lab-evolution"
                  @click="showLabEvolution = true"
                >
                  <s-tooltip>{{ tdc('Lab evolution') }}</s-tooltip>
                </s-btn>
                <s-btn
                  v-if="User.can('lab_evolution_paciente')"
                  flat dense round size="sm" icon="history"
                  data-test="open-lab-history"
                  @click="showLabHistory = true"
                >
                  <s-tooltip>{{ tdc('Lab history') }}</s-tooltip>
                </s-btn>
                <s-btn flat dense round size="sm" icon="open_in_new" :to="{ name: 'list_dadovital' }" />
              </q-card-section>
              <q-separator />
              <q-card-section>
                <div v-if="vitais.loading" class="flex flex-center q-pa-sm">
                  <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
                </div>
                <div v-else-if="!vitais.data" class="text-caption text-grey-6">
                  {{ tdc('No records') }}
                </div>
                <div v-else class="row q-col-gutter-sm">
                  <div class="col-6" v-if="vitais.data.ta_sistolica">
                    <div class="text-caption text-grey-6">{{ tdc('Blood Pressure') }}</div>
                    <div class="text-weight-medium">{{ vitais.data.ta_sistolica }}/{{ vitais.data.ta_diastolica }}</div>
                  </div>
                  <div class="col-6" v-if="vitais.data.temperatura">
                    <div class="text-caption text-grey-6">{{ tdc('Temp.') }}</div>
                    <div class="text-weight-medium">{{ vitais.data.temperatura }}°C</div>
                  </div>
                  <div class="col-6" v-if="vitais.data.frequencia_cardiaca">
                    <div class="text-caption text-grey-6">{{ tdc('Heart Rate') }}</div>
                    <div class="text-weight-medium">{{ vitais.data.frequencia_cardiaca }} bpm</div>
                  </div>
                  <div class="col-6" v-if="vitais.data.saturacao_oxigenio">
                    <div class="text-caption text-grey-6">{{ tdc('SpO₂') }}</div>
                    <div class="text-weight-medium">{{ vitais.data.saturacao_oxigenio }}%</div>
                  </div>
                  <div class="col-6" v-if="vitais.data.peso">
                    <div class="text-caption text-grey-6">{{ tdc('Weight') }}</div>
                    <div class="text-weight-medium">{{ vitais.data.peso }} kg</div>
                  </div>
                  <div class="col-12 text-caption text-grey-6 q-mt-xs">
                    {{ vitais.data.data }}
                  </div>
                </div>
              </q-card-section>
            </s-card>


              </div>
              <div class="col-12 col-md-6 q-gutter-md">
            <!-- DOENÇAS CORRENTES: managed in place (ClinicalListCard) -->
            <ClinicalListCard
              title="Current Conditions" add-label="Add condition" empty-text="No condition recorded"
              icon="coronavirus" color="warning"
              model="doencacorrente" endpoint="health/doencacorrentes" :paciente-id="route.params.id"
            />

            <!-- MEDICAÇÃO CORRENTE: managed in place (ClinicalListCard) -->
            <ClinicalListCard
              title="Current Medication" add-label="Add medication" empty-text="No medication recorded"
              icon="medication_liquid" color="secondary"
              model="medicacaocorrente" endpoint="health/medicacaocorrentes" :paciente-id="route.params.id"
            />

              </div>
            </div>
          </q-tab-panel>

          <q-tab-panel name="consultations" class="q-pa-md">
        <!-- CONSULTAS RECENTES -->
        <s-card flat bordered>
          <q-card-section class="row items-center">
            <div class="text-subtitle1 text-weight-medium">
              <q-icon name="health_and_safety" class="q-mr-xs" />
              {{ tdc('Recent Consultations') }}
            </div>
            <q-space />
            <s-btn flat dense no-caps color="primary" :label="tdc('View All')" :to="{ name: 'list_consulta' }" />
          </q-card-section>

          <q-separator />

          <div v-if="consultas.loading" class="flex flex-center q-pa-md">
            <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
          </div>
          <div v-else-if="!consultas.data.length" class="text-caption text-grey-6 q-pa-md text-center">
            {{ tdc('No consultations recorded') }}
          </div>
          <!-- every consultation with all its content (ConsultationCard) -->
          <div v-else class="q-pa-sm">
            <ConsultationCard v-for="c in consultas.data" :key="c.id" :consulta="c" />
          </div>
        </s-card>


          </q-tab-panel>

          <q-tab-panel name="appointments" class="q-pa-md">
        <!-- PRÓXIMAS MARCAÇÕES -->
        <s-card flat bordered>
          <q-card-section class="row items-center">
            <div class="text-subtitle1 text-weight-medium">
              <q-icon name="event" class="q-mr-xs" />
              {{ tdc('Upcoming Appointments') }}
            </div>
            <q-space />
            <s-btn
              flat dense no-caps color="primary" icon="add" :label="tdc('Schedule Consultation')"
              @click="openNovaMarcacao"
            />
          </q-card-section>

          <q-separator />

          <div v-if="agendas.loading" class="flex flex-center q-pa-md">
            <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
          </div>
          <div v-else-if="!agendas.data.length" class="text-caption text-grey-6 q-pa-md text-center">
            {{ tdc('No upcoming appointments') }}
          </div>
          <q-list v-else separator>
            <q-item v-for="a in agendas.data" :key="a.id">
              <q-item-section avatar>
                <q-badge :color="estadoAgendaColor(a.estado)" rounded />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ a.medico?.label || '—' }}</q-item-label>
                <q-item-label caption>{{ a.motivo || '—' }}</q-item-label>
                <!-- the consultation was charged (a draft sale): shown to the
                     reception; the sale opens only for who may see sales -->
                <q-item-label v-if="a.charge?.sale_id" caption>
                  <q-badge
                    color="positive"
                    :class="User.can('view_sale') ? 'cursor-pointer' : ''"
                    data-test="appointment-charged"
                    @click="openChargedSale(a)"
                  >
                    {{ tdc('Charged') }}
                  </q-badge>
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-item-label caption>{{ a.data }} {{ a.hora_inicio?.slice(0, 5) }}</q-item-label>
              </q-item-section>
              <q-item-section side top class="q-gutter-x-xs">
                <div class="row no-wrap q-gutter-x-xs">
                  <!-- reception: shown by state and permission (UX only; the
                       backend checks both and answers 409 otherwise) -->
                  <s-btn
                    v-if="canCheckIn(a)"
                    flat round size="md" icon="login" color="positive"
                    :loading="flowBusy === a.id"
                    data-test="appointment-check-in"
                    @click="checkIn(a)"
                  >
                    <s-tooltip>{{ tdc('Check in (patient arrived)') }}</s-tooltip>
                  </s-btn>
                  <s-btn
                    v-if="canCheckOut(a)"
                    flat round size="md" icon="logout" color="primary"
                    :loading="flowBusy === a.id"
                    data-test="appointment-check-out"
                    @click="checkOut(a)"
                  >
                    <s-tooltip>{{ tdc('Check out (patient leaves)') }}</s-tooltip>
                  </s-btn>
                  <!-- completed: the billing (the sale, or why not) -->
                  <s-btn
                    v-if="isCompleted(a)"
                    flat round size="md"
                    :icon="a.charge?.sale_id ? 'receipt_long' : 'request_quote'"
                    :color="a.charge?.sale_id ? 'positive' : 'grey'"
                    data-test="appointment-billing"
                    @click="openBillingStatus(a)"
                  >
                    <s-tooltip>{{ a.charge?.sale_id ? tdc('Open the charged sale') : tdc('Billing status') }}</s-tooltip>
                  </s-btn>
                  <s-btn
                    flat round size="md" icon="edit" color="primary"
                    @click="openEditMarcacao(a)"
                  >
                    <s-tooltip>{{ tdc('Edit') }}</s-tooltip>
                  </s-btn>
                  <s-btn
                    flat round size="md" icon="event_busy" color="negative"
                    @click="confirmCancelMarcacao(a)"
                  >
                    <s-tooltip>{{ tdc('Cancel') }}</s-tooltip>
                  </s-btn>
                </div>
              </q-item-section>
            </q-item>
          </q-list>
        </s-card>


          </q-tab-panel>

          <q-tab-panel name="timeline" class="q-pa-md">
        <!-- LINHA DO TEMPO (Fase 4 - cross-entity autorizado) -->
        <s-card flat bordered>
          <q-card-section class="row items-center">
            <div class="text-subtitle1 text-weight-medium">
              <q-icon name="timeline" class="q-mr-xs" />
              {{ tdc('Clinical Timeline') }}
            </div>
          </q-card-section>

          <q-separator />

          <div v-if="timeline.loading" class="flex flex-center q-pa-md">
            <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
          </div>
          <div v-else-if="!timeline.data.length" class="text-caption text-grey-6 q-pa-md text-center">
            {{ tdc('No events') }}
          </div>
          <q-list v-else separator>
            <q-item v-for="(e, index) in timeline.data" :key="index">
              <q-item-section avatar>
                <q-icon :name="timelineIcon(e.type)" color="primary" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ timelineSummary(e) }}</q-item-label>
                <q-item-label caption>
                  <q-badge
                    v-if="e.is_external"
                    color="warning"
                    outline
                    class="q-mr-xs"
                  >
                    {{ e.source_entity }} · {{ e.source_branch }}
                  </q-badge>
                  <span v-else class="text-grey-6">
                    {{ e.source_branch }}
                  </span>
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-item-label caption>{{ ds(e.date) || e.date }}</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </s-card>


          </q-tab-panel>

        </q-tab-panels>
      </s-card>
    </div>

    <agenda-consulta-dialog
      v-model="showAgendaDialog"
      :paciente-id="Paciente.row?.id"
      :paciente-label="Paciente.row?.person?.label"
      :edit-id="editAgendaId"
      @saved="fetchAgendas"
    />

    <lab-evolution-dialog v-model="showLabEvolution" :paciente-id="Paciente.row?.id" />
    <lab-history-dialog v-model="showLabHistory" :paciente-id="Paciente.row?.id" />
  </q-page>
</template>

<script setup>
import { statusColor as statusTone } from 'quasar_resaas'
import { reactive, ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { tdc, HTTPAuth, url, displayValue, usePageTitle, sDialog, AlertSuccess } from 'quasar_resaas'

import { usePacienteStore } from './pacienteStore'
import PacienteHeader from './PacienteHeaderPage.vue'
import AgendaConsultaDialog from './../components/AgendaConsultaDialog.vue'
import LabEvolutionDialog from './../components/LabEvolutionDialog.vue'
import LabHistoryDialog from './../components/LabHistoryDialog.vue'
import ConsultationCard from './../components/ConsultationCard.vue'
import ClinicalListCard from './../components/ClinicalListCard.vue'
import { useUserStore } from 'quasar_resaas'

const User = useUserStore()
const showLabEvolution = ref(false)
const showLabHistory = ref(false)

const route = useRoute()
const $q = useQuasar()
const Paciente = usePacienteStore()

const tab = ref('personal')

// tab title: "<patient name> - Patient" once the record is loaded
usePageTitle(() => {
  const name = Paciente.row?.person_data?.full_name || Paciente.row?.person?.label
  return name ? `${name} - ${tdc('Patient')}` : ''
})

function formatDate(value) {
  return ds(value)
}

// Only administrative facts about the PATIENT record itself - identity
// (occupation, blood type, ...) already shows in the person profile beside it.
const patientFacts = computed(() => {
  const row = Paciente.row || {}

  return [
    { icon: 'verified_user', label: tdc('Status'), value: tdc(displayValue(row.status)), badge: statusColor.value },
    { icon: 'tag', label: tdc('Patient No.'), value: row.nid },
    { icon: 'church', label: tdc('Religion'), value: row.religion },
    { icon: 'apartment', label: tdc('Branch'), value: displayValue(row.branch) },
    { icon: 'event_available', label: tdc('Registered on'), value: formatDate(row.created_at) }
  ]
})

const patientNotes = computed(() => {
  const row = Paciente.row || {}

  return [
    { icon: 'accessible', label: tdc('Special needs'), value: row.special_needs, tone: 'patient-note--info' },
    { icon: 'favorite_border', label: tdc('Care preferences'), value: row.care_preferences, tone: 'patient-note--soft' }
  ].filter(note => note.value)
})

const statusColor = computed(() => statusTone(Paciente.row?.status))

const showAgendaDialog = ref(false)
const editAgendaId = ref(null)

function openNovaMarcacao() {
  editAgendaId.value = null
  showAgendaDialog.value = true
}

function openEditMarcacao(a) {
  editAgendaId.value = a.id
  showAgendaDialog.value = true
}

// ---------------- PATIENT PORTAL ----------------
const portalBusy = ref(false)

// values interpolated into the dialog's HTML come from the server (the
// username derives from the patient's name): always escape them
function escapeHtml (value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function portalUrl (action) {
  return url({ type: 'u', url: `health/pacientes/${Paciente.row?.id}/${action}/` })
}

// after granting / revoking: show the new state at once, then re-read the
// record from the server (force: getById returns the cached row otherwise -
// that is why the badge and the button did not change)
async function reloadPaciente (portalAccess) {
  if (Paciente.row && portalAccess !== undefined) Paciente.row = { ...Paciente.row, portal_access: portalAccess }
  Paciente.row = await Paciente.getById(Paciente.row?.id, { force: true })
}

async function grantPortal () {
  portalBusy.value = true
  try {
    const { data } = await HTTPAuth.post(portalUrl('grant_portal_access'))
    await reloadPaciente(true)
    // the temporary password is shown once, here only
    sDialog({
      title: tdc('Patient portal access granted'),
      message: data.temporary_password
        ? `${escapeHtml(tdc('Username'))}: <b>${escapeHtml(data.username)}</b><br>${escapeHtml(tdc('Temporary password'))}: <b>${escapeHtml(data.temporary_password)}</b><br>${escapeHtml(tdc('Give these to the patient. The password must be changed at the first login.'))}`
        : `${escapeHtml(tdc('Username'))}: <b>${escapeHtml(data.username)}</b><br>${escapeHtml(tdc('The patient already has a password.'))}`,
      html: true,
      persistent: true,
    })
  } finally {
    portalBusy.value = false
  }
}

function revokePortal () {
  sDialog({
    title: tdc('Revoke portal access'),
    message: tdc('The patient will no longer be able to see their data in this entity.'),
    cancel: { flat: true, label: tdc('No') },
    ok: { color: 'negative', label: tdc('Revoke') },
    persistent: true,
  }).onOk(async () => {
    portalBusy.value = true
    try {
      await HTTPAuth.post(portalUrl('revoke_portal_access'))
      await reloadPaciente(false)
    } finally {
      portalBusy.value = false
    }
  })
}

function confirmCancelMarcacao(a) {
  sDialog({
    title: tdc('Cancel Consultation'),
    message: tdc('Are you sure you want to cancel this appointment?'),
    cancel: { flat: true, label: tdc('No') },
    ok: { color: 'negative', label: tdc('Yes, Cancel') },
    persistent: true,
  }).onOk(async () => {
    await HTTPAuth.patch(url({ type: 'u', url: `health/agendas/${a.id}/` }), { estado: 'cancelada' })
    await fetchAgendas()
  })
}

// ---------------- reception: check-in / check-out ----------------
// AgendaAPIView.check_in / check_out (explicit actions: the server checks the
// state, the day and the permission, and stamps the time).
const flowBusy = ref(null)
const estadoOf = (a) => a.estado?.value || a.estado
const isToday = (a) => a.data === new Date().toLocaleDateString('en-CA')

const canCheckIn = (a) => User.can('check_in_agenda') && isToday(a) && ['marcada', 'confirmada'].includes(estadoOf(a))
// a saved consultation (concluida) waits for the reception's check-out; once checked out
// (checked_out_at) the appointment leaves the queue: no check-out button
const canCheckOut = (a) => User.can('check_out_agenda') && (
  ['em_espera', 'em_atendimento'].includes(estadoOf(a)) || (estadoOf(a) === 'concluida' && !a.checked_out_at)
)
const isCompleted = (a) => estadoOf(a) === 'concluida'

const flowRouter = useRouter()

// a check-out that charged the consultation (a draft sale, clinical billing
// rules): say so, with the way to the sale for who may see it
function announceCharge(charge) {
  if (!charge?.sale_id) return
  $q.notify({
    type: 'info',
    message: tdc('Consultation charged: a sale was opened for the patient.'),
    timeout: 8000,
    actions: User.can('view_sale')
      ? [{ label: tdc('Open the sale'), color: 'white',
           handler: () => flowRouter.push({ name: 'view_sale', params: { id: charge.sale_id } }) }]
      : []
  })
}

// the charge shown on an appointment row opens its sale (who may view sales)
function openChargedSale(a) {
  if (!a.charge?.sale_id || !User.can('view_sale')) return
  flowRouter.push({ name: 'view_sale', params: { id: a.charge.sale_id } })
}

// the billing button of a completed appointment: charged -> its sale; not
// charged -> say why, and offer the billing rules to who may configure them
function openBillingStatus(a) {
  if (a.charge?.sale_id) {
    openChargedSale(a)
    return
  }
  $q.notify({
    type: 'info',
    message: tdc('Not charged: only a consultation of a patient who checked in is charged, and only when the Entity has a consultation billing rule.'),
    timeout: 10000,
    actions: User.can('list_clinicalbillingrule')
      ? [{ label: tdc('Billing rules'), color: 'white',
           handler: () => flowRouter.push({ name: 'list_clinicalbillingrule' }) }]
      : []
  })
}

// true when the step was done (the server accepted it)
async function runFlow(a, action, message) {
  flowBusy.value = a.id
  try {
    const { data } = await HTTPAuth.post(url({ type: 'u', url: `health/agendas/${a.id}/${action}/` }), {})
    AlertSuccess(tdc(message))
    announceCharge(data?.charge)
    await fetchAgendas()
    return true
  } catch {
    // the reason (409 wrong state / not today / already checked out, 403) goes through the alert funnel
    return false
  } finally {
    flowBusy.value = null
  }
}

function checkIn(a) {
  runFlow(a, 'check_in', 'Patient checked in.')
}

// the confirmation: check out only (stays in the queue list, now without the button),
// or check out and open the patient's page, where the operations after a consultation are
function checkOut(a) {
  sDialog({
    title: tdc('Check out (patient leaves)'),
    message: tdc('Check out this patient? The appointment will be marked as completed.'),
    cancel: { flat: true, label: tdc('No') },
    ok: { color: 'primary', label: tdc('Check out') },
    persistent: true,
    options: {
      type: 'radio',
      model: 'stay',
      items: [
        { label: tdc('Check out only'), value: 'stay' },
        { label: tdc('Check out and open the patient'), value: 'open' },
      ],
    },
  }).onOk(async (choice) => {
    const done = await runFlow(a, 'check_out', 'Patient checked out.')
    const patientId = a.paciente?.id ?? a.paciente
    if (done && choice === 'open' && patientId) {
      flowRouter.push({ name: 'view_paciente', params: { id: patientId } })
    }
  })
}

function estadoAgendaColor(estado) {
  const value = estado?.value || estado
  return {
    marcada: 'grey', confirmada: 'info', em_espera: 'warning',
    em_atendimento: 'primary', concluida: 'positive',
    cancelada: 'negative', faltou: 'negative',
  }[value] || 'grey'
}

// ---------------- SECÇÕES: cada uma carrega o seu próprio endpoint ----------------
function section(initial = []) {
  return reactive({ loading: true, data: initial })
}

const consultas = section([])
const agendas = section([])
const vitais = section(null)
const timeline = section([])

const TIMELINE_ICONS = {
  consultation: 'health_and_safety',
  prescription: 'medication',
  lab_request: 'science',
}

function timelineIcon(type) {
  return TIMELINE_ICONS[type] || 'event_note'
}

function timelineSummary(e) {
  if (e.summary) return e.summary
  return {
    consultation: tdc('Consultation'),
    prescription: tdc('Medical Prescription'),
    lab_request: tdc('Exam Request'),
  }[e.type] || e.type
}

async function fetchTimeline() {
  const personId = Paciente.row?.person?.id

  if (!personId) {
    timeline.data = []
    return
  }

  timeline.loading = true
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/pacientes/timeline',
      params: { person_id: personId },
    }))
    timeline.data = data.events ?? []
  } finally {
    timeline.loading = false
  }
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

async function fetchList(section, endpoint, params = {}) {
  section.loading = true
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: endpoint,
      params: { paciente: route.params.id, page_size: 5, ordering: '-data', ...params },
    }))
    section.data = data.results ?? data
  } finally {
    section.loading = false
  }
}

function fetchConsultas() {
  return fetchList(consultas, 'health/consultas')
}
async function fetchAgendas() {
  // O filtro automático da API só suporta correspondência exata (não
  // "__gte"), por isso filtramos "no futuro" aqui no cliente, sobre
  // uma janela razoável de registos.
  agendas.loading = true
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/agendas',
      params: { paciente: route.params.id, page_size: 30, ordering: '-data' },
    }))
    const rows = data.results ?? data
    const hoje = todayISO()

    agendas.data = rows
      .filter(a => a.data >= hoje && a.estado?.value !== 'cancelada' && a.estado?.value !== 'concluida')
      .sort((a, b) => (a.data + a.hora_inicio).localeCompare(b.data + b.hora_inicio))
      .slice(0, 5)
  } finally {
    agendas.loading = false
  }
}

async function fetchVitais() {
  vitais.loading = true
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/dadovitals',
      params: { paciente: route.params.id, page_size: 1, ordering: '-data,-hora' },
    }))
    const rows = data.results ?? data
    vitais.data = rows[0] || null
  } finally {
    vitais.loading = false
  }
}

function loadAllSections() {
  fetchConsultas()
  fetchAgendas()
  fetchVitais()
  fetchTimeline()
}

watch(
  () => route.params.id,
  async (id) => {
    if (!id) return

    // a row restored from storage (F5) is a snapshot: revalidate it
    if (String(Paciente.row?.id) !== String(id) || Paciente.persistRestored?.('row')) {
      Paciente.row = await Paciente.getById(id)
    }

    loadAllSections()
  },
  { immediate: true }
)

onMounted(async () => {
  await Paciente.init()
})
</script>

<style scoped>
.pre-line { white-space: pre-line; }

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 15px;
}
.section-title .q-icon { color: var(--q-primary); }
/* the portal buttons in the Patient data header keep their own colour */
.section-title [data-test="portal-access"] .q-icon { color: inherit; }

.patient-data__item { min-height: 44px; }
.patient-data__icon { min-width: 36px; color: var(--q-primary); }
.patient-data__label {
  font-size: 11px;
  letter-spacing: .06em;
  text-transform: uppercase;
  opacity: .65;
}

.patient-note {
  padding: 10px 12px;
  border-radius: var(--s-radius, 8px);
  border-left: 4px solid var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}
.patient-note--info {
  border-left-color: var(--q-warning);
  background: color-mix(in srgb, var(--q-warning) 12%, transparent);
}
.patient-note__label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .06em;
  text-transform: uppercase;
  opacity: .8;
}
.border-negative {
  border-color: var(--q-negative) !important;
}
</style>
