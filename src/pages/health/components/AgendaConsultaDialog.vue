<template>
  <q-dialog :model-value="modelValue" @update:model-value="onToggle" persistent>
    <s-modal-card :title="isEditMode ? tdc('Edit Consultation') : tdc('Schedule Consultation')" icon="event" width="760px" @close="close">
      <div v-if="pacienteId">
        <div class="text-caption text-grey-6">{{ tdc('Patient') }}</div>
        <div class="text-subtitle1">{{ pacienteLabel || pacienteId }}</div>
      </div>

      <div v-if="loadingEdit" class="flex flex-center q-pa-xl">
        <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
      </div>

      <div v-else>
        <q-stepper
          v-model="step"
          flat
          color="primary"
          animated
          header-nav
          :contracted="$q.screen.lt.sm"
        >
          <!-- ============ STEP 1: TIPO DE CONSULTA ============ -->
          <q-step
            v-if="!isEditMode"
            :name="1"
            :title="tdc('Consultation Type')"
            icon="category"
            :done="step > 1 && !!form.especialidade"
          >
            <div v-if="!pacienteId" class="q-mb-md">
              <s-select
                v-model="form.paciente"
                :api="pacienteSelectUrl"
                option-label="label" option-value="value"
                emit-value map-options
                :page-size="0"
                :label="tdc('Patient')"
              />
            </div>

            <!-- the branch the consultation is booked for: the current one, or
                 another of the clinic with book_other_branch_agenda
                 (AgendaAPIView.booking_options); its doctors and hours follow -->
            <q-select
              v-model="form.branch"
              :options="branchOptions"
              option-value="id"
              option-label="name"
              emit-value
              map-options
              outlined
              dense
              class="q-mb-md"
              :label="tdc('Branch')"
              :disable="branchOptions.length < 2"
              data-test="booking-branch"
              @update:model-value="onBranchChanged"
            />

            <div class="text-caption text-grey-6 q-mb-sm">
              {{ tdc('Choose the consultation type to filter available doctors.') }}
            </div>

            <s-select
              v-model="form.especialidade"
              :page-size="0"
              :api="especialidadeSelectUrl"
              option-label="label" option-value="value"
              emit-value map-options
              :label="tdc('Consultation Type / Specialty')"
              @update:model-value="onEspecialidadeChanged"
            />

            <div v-if="isGeral" class="text-caption text-grey-6 q-mt-sm">
              <q-icon name="info" size="16px" class="q-mr-xs" />
              {{ tdc('No need to choose a doctor - the patient will be seen by any available doctor at the health unit.') }}
            </div>

          </q-step>

          <!-- ============ STEP 2: MÉDICO (skipped for a "GERAL"-code specialty:
               the patient sees any available doctor, chosen on site) ============ -->
          <q-step
            v-if="!isEditMode && !isGeral"
            :name="2"
            :title="tdc('Doctor')"
            icon="medical_services"
            :done="step > 2 && !!form.medico"
          >
            <div v-if="loadingMedicos" class="flex flex-center q-pa-md">
              <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
            </div>
            <div v-else-if="!medicoOptions.length" class="text-caption text-grey-6 q-pa-md text-center">
              {{ tdc('No active doctor found for this specialty.') }}
            </div>
            <q-list v-else bordered separator class="rounded-borders">
              <q-item
                v-for="m in medicoOptions" :key="m.employeeId" clickable
                :active="form.medico === m.employeeId"
                active-class="bg-blue-1 text-primary"
                @click="selectMedico(m)"
              >
                <q-item-section avatar>
                  <q-avatar color="primary" text-color="white" icon="person" />
                </q-item-section>
                <q-item-section>
                  <q-item-label>{{ m.label }}</q-item-label>
                  <q-item-label caption>{{ m.especialidadeLabels.join(', ') || '—' }}</q-item-label>
                </q-item-section>
                <q-item-section side v-if="form.medico === m.employeeId">
                  <q-icon name="check_circle" color="primary" />
                </q-item-section>
              </q-item>
            </q-list>
          </q-step>

          <!-- ============ STEP 3: DATA E HORA ============ -->
          <q-step
            :name="3"
            :title="tdc('Date and Time')"
            icon="event_available"
            :done="step > 3 && (immediate || !!form.hora_inicio)"
          >
            <!-- "Now": the patient is here - checked in at once, waiting for vital signs -->
            <div v-if="canBookNow" class="q-mb-md">
              <s-toggle
                v-model="immediate"
                :label="tdc('Now: the patient is here')"
                data-test="book-now"
              />
              <div v-if="immediate" class="text-caption text-grey-7 q-mt-xs">
                {{ tdc('The appointment is for today at the current time, already checked in: the patient waits for vital signs.') }}
              </div>
            </div>

            <div v-if="isEditMode" class="q-mb-md">
              <div class="text-caption text-grey-6">{{ tdc('Doctor') }}</div>
              <div class="text-subtitle1">{{ medicoSelecionadoLabel }}</div>
            </div>

            <div v-if="!immediate" class="row q-col-gutter-md">
              <div class="col-12 col-sm-6 flex flex-center">
                <q-date
                  v-model="form.data"
                  :options="dateOptions"
                  flat bordered
                  :locale="dateLocale"
                  @update:model-value="onDataChanged"
                />
              </div>

              <div class="col-12 col-sm-6">
                <template v-if="isGeral">
                  <!-- No doctor to check availability against: any time picked here is
                       just when the patient is expected at the unit. -->
                  <s-time v-model="form.hora_inicio" :label="tdc('Time')" @update:model-value="onGeralHoraChanged" />
                  <!-- the branch's opening hours that day (booking_slots without a doctor) -->
                  <div v-if="form.data && geralHours" class="text-caption q-mt-xs" :class="geralHours.length ? 'text-grey-7' : 'text-negative'" data-test="geral-branch-hours">
                    <q-icon name="schedule" class="q-mr-xs" />
                    <template v-if="geralHours.length">{{ tdc('Branch opening hours') }}: {{ formatIntervals(geralHours) }}</template>
                    <template v-else>{{ tdc('The branch is closed on this day.') }}</template>
                  </div>
                  <q-select
                    v-model="duracaoMin"
                    :options="duracaoOptions"
                    emit-value map-options
                    dense outlined
                    class="q-mt-md"
                    :label="tdc('Consultation Duration')"
                    @update:model-value="onGeralHoraChanged"
                  />
                </template>

                <template v-else>
                  <q-select
                    v-model="duracaoMin"
                    :options="duracaoOptions"
                    emit-value map-options
                    dense outlined
                    class="q-mb-md"
                    :label="tdc('Consultation Duration')"
                    @update:model-value="buildSlots"
                  />

                  <div class="text-caption text-grey-6 q-mb-xs">
                    {{ tdc('Available Times') }} — {{ ds(form.data) || form.data }}
                  </div>

                  <div v-if="loadingSlots" class="flex flex-center q-pa-md">
                    <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
                  </div>
                  <div v-else-if="slotSource === 'doctor_and_branch'" class="text-caption text-grey-7 q-pa-sm rounded-borders" data-test="slot-schedules">
                    <q-icon name="info" class="q-mr-xs" />
                    {{ tdc('Times inside the doctor\'s schedule and the branch\'s opening hours.') }}
                    <div>{{ tdc('Doctor') }}: {{ formatIntervals(slotSchedules.doctor) }}</div>
                    <div>{{ tdc('Branch') }}: {{ formatIntervals(slotSchedules.branch) || tdc('Closed') }}</div>
                  </div>
                  <div v-else-if="slotSource !== 'doctor'" class="text-caption text-warning q-pa-sm bg-orange-1 rounded-borders">
                    <q-icon name="warning" class="q-mr-xs" />
                    {{ slotSource === 'branch'
                      ? tdc('Doctor has no schedule configured for this day — using the branch\'s opening hours.')
                      : tdc('Doctor has no schedule configured for this day — using default hours (08:00-17:00).') }}
                    <br>
                  </div>

                  <div v-if="!loadingSlots && !slots.length" class="text-caption text-grey-6 q-pa-md text-center">
                    {{ tdc('No available times on this day.') }}
                  </div>

                  <div v-else class="row q-gutter-xs slot-grid">
                    <q-btn
                      v-for="s in slots" :key="s.inicio"
                      dense no-caps
                      :disable="s.busy || s.past"
                      :outline="form.hora_inicio !== s.inicio"
                      :color="form.hora_inicio === s.inicio ? 'primary' : (s.busy ? 'grey-5' : 'primary')"
                      :label="s.inicio"
                      class="slot-btn"
                      @click="selectSlot(s)"
                    />
                  </div>
                </template>
              </div>
            </div>
          </q-step>

          <!-- ============ STEP 4: CONFIRMAÇÃO ============ -->
          <q-step
            :name="4"
            :title="tdc('Confirmation')"
            icon="fact_check"
          >
            <s-card flat bordered class="q-pa-sm q-mb-md bg-grey-1">
              <div class="text-caption text-grey-7">{{ tdc('Summary') }}</div>
              <div class="text-body2 q-mt-xs">
                <div><b>{{ tdc('Doctor') }}:</b> {{ isGeral ? tdc('Any available doctor') : medicoSelecionadoLabel }}</div>
                <template v-if="immediate">
                  <div><b>{{ tdc('When') }}:</b> {{ tdc('Now') }} — {{ tdc('Checked in, waiting for vital signs') }}</div>
                </template>
                <template v-else>
                  <div><b>{{ tdc('Date') }}:</b> {{ ds(form.data) || form.data }}</div>
                  <div><b>{{ tdc('Time') }}:</b> {{ form.hora_inicio }} — {{ form.hora_fim }}</div>
                </template>
              </div>
            </s-card>

            <s-select
              v-model="form.consultorio"
              :api="consultorioSelectUrl"
              option-label="label" option-value="value"
              emit-value map-options clearable
              :label="tdc('Consulting Room') + ' (' + tdc('optional') + ')'"
              class="q-mb-md"
            />

            <!-- the appointment's evolution: the time of each step the backend recorded -->
            <div v-if="isEditMode && evolution" class="q-mb-md" data-test="agenda-evolution">
              <div class="text-subtitle2 q-mb-xs">{{ tdc('Evolution') }}</div>
              <q-timeline color="primary" layout="dense">
                <q-timeline-entry
                  v-for="step in evolutionSteps"
                  :key="step.key"
                  :title="tdc(step.label)"
                  :subtitle="step.time || tdc('Not yet')"
                  :icon="step.time ? 'check' : 'radio_button_unchecked'"
                  :color="step.time ? 'positive' : 'grey-5'"
                />
              </q-timeline>
            </div>

            <q-select
              v-if="!immediate"
              v-model="form.estado"
              :options="estadoOptions"
              emit-value map-options
              :label="tdc('Status')"
              class="q-mb-md"
            />

            <q-input v-model="form.motivo" type="textarea" autogrow :label="tdc('Reason')" class="q-mb-md" />
            <q-input
              v-model="form.observacao" type="textarea" autogrow
              :label="tdc('Observation') + ' (' + tdc('optional') + ')'"
            />

            <div v-if="errorMsg" class="text-negative text-caption q-mt-sm">{{ errorMsg }}</div>
          </q-step>
        </q-stepper>
      </div>

      <!-- static footer (the modal pattern): the step navigation never scrolls away -->
      <template v-if="!loadingEdit" #footer>
        <s-btn v-if="prevStep" flat :label="tdc('Back')" icon="arrow_back" data-test="step-back" @click="step = prevStep" />
        <q-space />
        <s-btn
          v-if="step < 4"
          color="primary" :label="tdc('Continue')" icon-right="arrow_forward"
          :disable="!canGoNext"
          data-test="step-next"
          @click="goNext"
        />
        <s-btn
          v-else
          color="primary"
          :label="isEditMode ? tdc('Save Changes') : (immediate ? tdc('Check in now') : tdc('Schedule Consultation'))"
          icon-right="event_available"
          :loading="saving"
          data-test="step-save"
          @click="save"
        />
      </template>
    </s-modal-card>
  </q-dialog>
</template>

<script setup>
import { reactive, ref, watch, computed } from 'vue'
import { tdc, url, HTTPAuth, errorMessage, useUserStore } from 'quasar_resaas'
import { useAgendaStore } from './../agenda/agendaStore'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  pacienteId: { type: String, default: null },
  pacienteLabel: { type: String, default: null },
  editId: { type: String, default: null },
})

const isEditMode = computed(() => !!props.editId)
const editMedicoLabel = ref('')

const emit = defineEmits(['update:modelValue', 'saved'])

const Agenda = useAgendaStore()
const User = useUserStore()

// "Now" (walk-in): only when booking (not editing) and allowed to check in -
// the backend refuses it otherwise (403) and decides date, time and state.
const immediate = ref(false)
const canBookNow = computed(() => !isEditMode.value && User.can('check_in_agenda'))

const step = ref(1)

const pacienteSelectUrl = url({ type: 'u', url: 'health/pacientes', params: { select: 'true' } })
const especialidadeSelectUrl = url({ type: 'u', url: 'hr/specialtys/', params: { select: 'true' } })
const consultorioSelectUrl = url({ type: 'u', url: 'health/consultorios', params: { select: 'true' } })

const estadoOptions = [
  { label: tdc('Scheduled'), value: 'marcada' },
  { label: tdc('Confirmed'), value: 'confirmada' },
  { label: tdc('Waiting'), value: 'em_espera' },
  { label: tdc('In Progress'), value: 'em_atendimento' },
  { label: tdc('Completed'), value: 'concluida' },
  { label: tdc('Cancelled'), value: 'cancelada' },
  { label: tdc('No-show'), value: 'faltou' },
]

const duracaoOptions = [
  { label: '15 ' + tdc('min'), value: 15 },
  { label: '30 ' + tdc('min'), value: 30 },
  { label: '45 ' + tdc('min'), value: 45 },
  { label: '60 ' + tdc('min'), value: 60 },
]

// the date picker's own day / month names, in the user's language (never a fixed one)
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const dateLocale = {
  days: dayNames.map(name => tdc(name)),
  daysShort: dayNames.map(name => tdc(name.slice(0, 3))),
  months: monthNames.map(name => tdc(name)),
  monthsShort: monthNames.map(name => tdc(name.slice(0, 3))),
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function toDateStr(d) {
  return d.toISOString().slice(0, 10).replace(/-/g, '/')
}

function dateOptions(dateStr) {
  // dateStr no formato YYYY/MM/DD (padrão do q-date) — bloqueia datas passadas
  return dateStr >= toDateStr(new Date())
}

function emptyForm() {
  return {
    paciente: props.pacienteId || null,
    branch: User.Branch?.id || null,
    especialidade: null,
    medico: null,
    consultorio: null,
    data: todayISO().replace(/-/g, '/'),
    hora_inicio: null,
    hora_fim: null,
    estado: 'marcada',
    motivo: '',
    observacao: '',
  }
}

const form = reactive(emptyForm())
const saving = ref(false)
const errorMsg = ref('')

const canLeaveStep1 = computed(() => !!form.especialidade && !!(props.pacienteId || form.paciente))

// step navigation, shown in the modal's static footer
const prevStep = computed(() => ({
  1: null,
  2: 1,
  3: isEditMode.value ? null : (isGeral.value ? 1 : 2),
  4: 3,
})[step.value] ?? null)

const canGoNext = computed(() => ({
  1: canLeaveStep1.value,
  2: !!form.medico,
  3: immediate.value || !!form.hora_inicio,
})[step.value] ?? false)

function goNext() {
  if (!canGoNext.value) return
  if (step.value === 1) step.value = isGeral.value ? 3 : 2
  else step.value += 1
}

// ---------------- ESPECIALIDADE "GERAL" (no doctor chosen at booking time) ----------------
// especialidadeSelectUrl (?select=true) only returns {id, value, label} - the
// specialty's own `code` is fetched separately, once, when the choice changes.
const especialidadeCode = ref('')
// The booking keeps its specialty (Agenda.especialidade), but bookings made
// before it existed have none - so in edit mode the signal of a "GERAL"
// booking stays that it has no medico at all.
const isGeral = computed(() => (
  isEditMode.value ? !form.medico : especialidadeCode.value.toUpperCase() === 'GERAL'
))

async function loadEspecialidadeCode() {
  especialidadeCode.value = ''
  if (!form.especialidade) return
  try {
    const { data } = await HTTPAuth.get(url({ type: 'u', url: `hr/specialtys/${form.especialidade}/` }))
    especialidadeCode.value = data.code || ''
  } catch {
    especialidadeCode.value = ''
  }
}

// ---------------- MÉDICOS (filtrados client-side por especialidade) ----------------
const medicos = ref([])
const loadingMedicos = ref(false)

// the branches one may book in and the chosen branch's doctors (with their
// specialties), shaped as the doctor list below reads them
const branchOptions = ref([])

async function loadMedicos() {
  loadingMedicos.value = true
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/agendas/booking_options/',
      params: { branch: form.branch || undefined },
    }))
    branchOptions.value = data.branches || []
    if (!form.branch) form.branch = data.branch
    medicos.value = (data.doctors || []).map(d => ({
      employee: { id: d.employee_id },
      label: d.label,
      especialidade: d.specialties || [],
    }))
  } finally {
    loadingMedicos.value = false
  }
}

function onBranchChanged() {
  form.medico = null
  form.hora_inicio = null
  form.hora_fim = null
  slots.value = []
  loadMedicos()
  loadGeralHours()
}

const medicoOptions = computed(() => {
  if (!form.especialidade) return []
  return medicos.value
    .filter(m => (m.especialidade || []).some(e => e.id === form.especialidade || e.value === form.especialidade))
    .map(m => ({
      employeeId: m.employee?.value || m.employee?.id,
      label: m.label || m.employee?.label,
      especialidadeLabels: (m.especialidade || []).map(e => e.label),
    }))
    .filter(m => !!m.employeeId)
})

const medicoSelecionadoLabel = computed(() => {
  const m = medicoOptions.value.find(x => x.employeeId === form.medico)
  return m?.label || editMedicoLabel.value || '—'
})

function onEspecialidadeChanged() {
  form.medico = null
  form.hora_inicio = null
  form.hora_fim = null
  loadEspecialidadeCode()
  if (form.especialidade) loadMedicos()
}

// GERAL has no per-doctor schedule to check: hora_fim is simply hora_inicio + duration
function onGeralHoraChanged() {
  if (!form.hora_inicio) {
    form.hora_fim = null
    return
  }
  const [h, m] = form.hora_inicio.split(':').map(Number)
  const total = h * 60 + m + duracaoMin.value
  form.hora_fim = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function selectMedico(m) {
  form.medico = m.employeeId
}

// ---------------- DISPONIBILIDADE (HorarioMedico + Agenda) ----------------
const slots = ref([])
const loadingSlots = ref(false)
const horarioConfigurado = ref(true)
// where the free times came from: 'doctor_and_branch' (both schedules, only
// the times in the two) | 'doctor' | 'branch' | 'default'
const slotSource = ref('doctor')
// each schedule of the day, as the backend sent them ([[HH:MM, HH:MM]] or null)
const slotSchedules = ref({ doctor: null, branch: null })
// GERAL (no doctor): the branch's opening hours that day, null = not configured
const geralHours = ref(null)

function formatIntervals (intervals) {
  return (intervals || []).map(([start, end]) => `${start}–${end}`).join(', ')
}

async function loadGeralHours () {
  geralHours.value = null
  if (!isGeral.value || !form.data) return
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/agendas/booking_slots/',
      params: { branch: form.branch || undefined, data: form.data.replace(/\//g, '-') },
    }))
    geralHours.value = data.branch
  } catch {
    geralHours.value = null
  }
}
const duracaoMin = ref(30)

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
function toHHMM(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0')
  const m = String(mins % 60).padStart(2, '0')
  return `${h}:${m}`
}
// dia_semana no backend segue date.weekday() do Python: Segunda=0 ... Domingo=6

async function buildSlots() {
  if (!form.medico || !form.data) {
    slots.value = []
    return
  }
  loadingSlots.value = true
  form.hora_inicio = null
  form.hora_fim = null
  try {
    const iso = form.data.replace(/\//g, '-')

    // the doctor's schedule, else the branch's opening hours, else
    // 08:00-17:00 - and the doctor's busy times in any branch
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/agendas/booking_slots/',
      params: { branch: form.branch || undefined, medico: form.medico, data: iso, exclude: props.editId || undefined },
    }))
    slotSource.value = data.source
    slotSchedules.value = { doctor: data.doctor || null, branch: data.branch || null }
    horarioConfigurado.value = data.source === 'doctor' || data.source === 'doctor_and_branch'
    const horarios = (data.intervals || []).map(([inicio, fim]) => ({ hora_inicio: inicio, hora_fim: fim }))
    const agendas = (data.busy || []).map(([inicio, fim]) => ({ inicio: toMinutes(inicio), fim: toMinutes(fim) }))

    const nowMin = iso === todayISO() ? (new Date().getHours() * 60 + new Date().getMinutes()) : -1

    const generated = []
    for (const h of horarios) {
      const inicio = toMinutes(h.hora_inicio.slice(0, 5))
      const fim = toMinutes(h.hora_fim.slice(0, 5))
      for (let t = inicio; t + duracaoMin.value <= fim; t += duracaoMin.value) {
        const slotFim = t + duracaoMin.value
        const busy = agendas.some(a => t < a.fim && slotFim > a.inicio)
        generated.push({
          inicio: toHHMM(t),
          fim: toHHMM(slotFim),
          busy,
          past: nowMin >= 0 && t <= nowMin,
        })
      }
    }
    slots.value = generated
  } finally {
    loadingSlots.value = false
  }
}

function onDataChanged() {
  loadGeralHours()
  buildSlots()
}

function selectSlot(s) {
  if (s.busy || s.past) return
  form.hora_inicio = s.inicio
  form.hora_fim = s.fim
}

watch(() => form.medico, (val) => {
  if (val) buildSlots()
})

// ---------------- MODO EDIÇÃO ----------------
const loadingEdit = ref(false)

// the timestamps the backend records along the appointment (null = not reached yet)
const evolution = ref(null)
const evolutionSteps = computed(() => {
  const e = evolution.value || {}
  const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : null)
  return [
    { key: 'checked_in_at', label: 'Checked in', time: hhmm(e.checked_in_at) },
    { key: 'service_started_at', label: 'In progress', time: hhmm(e.service_started_at) },
    { key: 'completed_at', label: 'Completed', time: hhmm(e.completed_at) },
    { key: 'checked_out_at', label: 'Checked out', time: hhmm(e.checked_out_at) },
  ]
})
const originalHoraInicio = ref(null)
const originalHoraFim = ref(null)

function closestDuracao(mins) {
  return duracaoOptions.reduce((best, opt) =>
    Math.abs(opt.value - mins) < Math.abs(best - mins) ? opt.value : best, 30)
}

async function loadForEdit(id) {
  loadingEdit.value = true
  try {
    const { data } = await HTTPAuth.get(url({ type: 'u', url: `health/agendas/${id}/` }))

    form.paciente = data.paciente?.value || data.paciente?.id
    form.especialidade = data.especialidade?.value || data.especialidade?.id || null
    form.branch = data.branch?.value || data.branch?.id || data.branch || form.branch
    form.medico = data.medico?.value || data.medico?.id || null
    form.consultorio = data.consultorio?.value || data.consultorio?.id || null
    form.data = data.data.replace(/-/g, '/')
    form.estado = data.estado?.value || data.estado
    evolution.value = {
      checked_in_at: data.checked_in_at,
      service_started_at: data.service_started_at,
      completed_at: data.completed_at,
      checked_out_at: data.checked_out_at,
    }
    form.motivo = data.motivo || ''
    form.observacao = data.observacao || ''

    editMedicoLabel.value = data.medico?.label || ''

    const hi = data.hora_inicio.slice(0, 5)
    const hf = data.hora_fim ? data.hora_fim.slice(0, 5) : null
    originalHoraInicio.value = hi
    originalHoraFim.value = hf

    duracaoMin.value = hf ? closestDuracao(toMinutes(hf) - toMinutes(hi)) : 30

    step.value = 3

    await buildSlots()

    // buildSlots() limpa hora_inicio/hora_fim ao recalcular a grelha —
    // repõe o horário original da marcação (a própria marcação é
    // excluída do cálculo de ocupação, por isso o botão correspondente
    // fica disponível e é realçado normalmente).
    form.hora_inicio = hi
    form.hora_fim = hf
  } finally {
    loadingEdit.value = false
  }
}

// ---------------- DIÁLOGO ----------------
function resetForm() {
  Object.assign(form, emptyForm())
  immediate.value = false
  errorMsg.value = ''
  step.value = 1
  slots.value = []
  medicos.value = []
  editMedicoLabel.value = ''
  especialidadeCode.value = ''
}

function onToggle(val) {
  emit('update:modelValue', val)
}

function close() {
  emit('update:modelValue', false)
}

function extractError(e) {
  return errorMessage(e) || tdc('Error scheduling consultation.')
}

async function save() {
  errorMsg.value = ''

  if (!form.paciente || (!form.medico && !isGeral.value) || (!immediate.value && (!form.data || !form.hora_inicio))) {
    errorMsg.value = tdc('Patient, doctor, date and start time are required.')
    return
  }

  saving.value = true
  try {
    const payload = {
      paciente: form.paciente,
      // the ONE specialty of the consultation: its PDFs' signature line and
      // the certificate take it (Agenda.especialidade)
      especialidade: form.especialidade,
      medico: form.medico,
      consultorio: form.consultorio,
      data: form.data.replace(/\//g, '-'),
      hora_inicio: form.hora_inicio,
      hora_fim: form.hora_fim,
      estado: form.estado,
      motivo: form.motivo,
      observacao: form.observacao,
    }
    if (immediate.value) {
      // the server sets today / now / waiting; sent only so the form is valid
      const now = new Date()
      Object.assign(payload, {
        immediate: true,
        data: todayISO(),
        hora_inicio: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        hora_fim: null,
        estado: 'em_espera',
      })
    }

    let result
    if (isEditMode.value) {
      const { data } = await HTTPAuth.patch(url({ type: 'u', url: `health/agendas/${props.editId}/` }), payload)
      result = data
    } else if (form.branch && String(form.branch) !== String(User.Branch?.id)) {
      // another branch of the clinic (book_other_branch_agenda)
      const { data } = await HTTPAuth.post(url({ type: 'u', url: 'health/agendas/book_other_branch/' }), {
        ...payload, branch: form.branch,
      })
      result = data
    } else {
      Agenda.form = payload
      result = await Agenda.create()
    }

    emit('saved', result)
    close()
  } catch (e) {
    errorMsg.value = extractError(e)
  } finally {
    saving.value = false
  }
}

// sempre que o diálogo abre, recomeça do zero (ou carrega a marcação, em modo edição)
watch(() => props.modelValue, (open) => {
  if (!open) return

  resetForm()
  // the branches and the current branch's doctors
  loadMedicos()
  if (isEditMode.value) loadForEdit(props.editId)
})
</script>

<style scoped>
.slot-grid {
  max-height: 260px;
  overflow-y: auto;
}
.slot-btn {
  min-width: 68px;
}
</style>
