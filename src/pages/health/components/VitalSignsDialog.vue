<template>
  <q-dialog v-model="open" persistent full-width full-height>
    <!-- full width and height: the card fills the dialog (s-modal-card fullscreen);
         header and footer stay in place, only the body scrolls -->
    <s-modal-card
      :title="editingId ? tdc('Edit record') : tdc('Record vital signs')"
      icon="monitor_heart"
      fullscreen
      data-test="vital-signs-dialog"
      @close="open = false"
    >
      <!-- record now / the patient's earlier records as charts (view_dadovital) -->
      <template v-if="ctx && canSeeCharts" #subheader>
        <q-tabs v-model="tab" dense no-caps align="justify" class="text-primary full-width">
          <q-tab name="record" icon="edit_note" :label="tdc('Record')" data-test="vital-signs-tab-record" />
          <q-tab name="charts" icon="show_chart" :label="tdc('Charts')" data-test="vital-signs-tab-charts" />
          <q-tab name="all" icon="stacked_line_chart" :label="tdc('All')" data-test="vital-signs-tab-all" />
        </q-tabs>
      </template>

      <div v-if="loading" class="flex flex-center q-pa-xl">
        <q-spinner color="primary" size="42px" />
      </div>

      <div v-else-if="loadError" class="column flex-center q-pa-xl text-negative" data-test="vital-signs-load-error">
        <q-icon name="error_outline" size="36px" />
        <div class="q-mt-sm text-center">{{ loadError }}</div>
      </div>

      <!-- Enter never saves: Enter and Tab move between the inputs only
           (Shift goes back), and wrap from the last to the first -->
      <div v-else-if="ctx && tab === 'record'" ref="recordArea" class="vitals" @keydown="onFieldKey">
        <!-- ============ who / what: filled in by the server, read only ============ -->
        <div class="row q-col-gutter-sm q-mb-md">
          <div class="col-12 col-md-5">
            <div class="vitals-context" data-test="vital-signs-patient">
              <q-avatar size="52px" class="vitals-context__avatar">
                <img v-if="patient?.photo" :src="patient.photo" alt="">
                <span v-else>{{ initials(patient?.full_name) }}</span>
              </q-avatar>
              <div class="q-ml-md ellipsis">
                <div class="text-caption text-grey-6">{{ tdc('Patient') }}</div>
                <div class="text-subtitle1 text-weight-medium ellipsis">{{ patient?.full_name || '-' }}</div>
                <div class="text-caption">
                  <span v-if="patient?.age !== null && patient?.age !== undefined">{{ patient.age }} {{ tdc('years') }}</span>
                  <span v-if="patient?.gender"> · {{ tdc(displayValue(patient.gender)) }}</span>
                  <span v-if="ctx.patient.nid"> · {{ ctx.patient.nid }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-md-4">
            <div class="vitals-context">
              <q-icon name="event" size="28px" color="primary" />
              <div class="q-ml-md ellipsis">
                <div class="text-caption text-grey-6">{{ tdc('Appointment') }}</div>
                <div v-if="!ctx.agenda" class="text-body2 text-weight-medium" data-test="vital-signs-no-appointment">
                  {{ tdc('No appointment today') }}
                </div>
                <div v-else class="text-body2 text-weight-medium">{{ ds(ctx.agenda.date) || ctx.agenda.date }} {{ ctx.agenda.time || '' }}</div>
                <div v-if="ctx.agenda" class="text-caption ellipsis">
                  {{ tdc('Doctor') }}: {{ ctx.doctor?.full_name || '-' }}
                  <span v-if="ctx.agenda.checked_in_at"> · {{ tdc('Check-in') }} {{ timeOf(ctx.agenda.checked_in_at) }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-sm-6 col-md-3">
            <div class="vitals-context" data-test="vital-signs-professional">
              <q-icon name="badge" size="28px" color="primary" />
              <div class="q-ml-md ellipsis">
                <div class="text-caption text-grey-6">{{ tdc('Recorded by') }}</div>
                <div class="text-body2 text-weight-medium ellipsis">{{ ctx.professional.person?.full_name }}</div>
                <div v-if="ctx.professional.position" class="text-caption ellipsis">{{ ctx.professional.position }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="row items-center justify-center q-mb-md q-gutter-sm">
          <span class="text-caption text-grey-7">{{ tdc('Type') }}</span>
          <q-btn-toggle
            v-model="tipo"
            no-caps rounded unelevated dense
            toggle-color="primary"
            :options="TIPOS.map(t => ({ value: t.value, label: tdc(t.label) }))"
            data-test="vital-signs-type"
          />
        </div>

        <div class="row q-col-gutter-md">
          <!-- ============ what is typed: the vital signs only ============ -->
          <div class="col-12 col-md-8">
            <div v-for="section in SECTIONS" :key="section.name" class="q-mb-md">
              <div class="vitals-section-title vitals-section-title--actions">
                <span class="vitals-section-title__label">
                  <q-icon :name="section.icon" size="18px" /> {{ tdc(section.label) }}
                </span>
                <!-- right after "Vital signs": the last record can be corrected by its
                     author within the edit window (backend flag `editable` +
                     change_dadovital, UX only) -->
                <template v-if="section.name === 'vitals'">
                  <s-btn
                    v-if="!editingId && canEditPrevious"
                    flat dense no-caps size="sm" color="primary" icon="edit"
                    class="q-ml-sm"
                    :label="tdc('Edit last record')"
                    data-test="vital-signs-edit-last"
                    @click="editPrevious"
                  />
                  <s-btn
                    v-if="editingId"
                    flat dense no-caps size="sm" color="primary" icon="add"
                    class="q-ml-sm"
                    :label="tdc('New record')"
                    data-test="vital-signs-new-record"
                    @click="newRecord"
                  />
                </template>
              </div>

              <div class="row q-col-gutter-sm">
                <div v-for="f in section.fields" :key="f.key" :class="f.cols || 'col-6 col-sm-4'">
                  <div class="vital-tile" :class="`vital-tile--${statusOf(f.key).level}`" :data-test="`vital-${f.key}`">
                    <div class="row items-center no-wrap">
                      <q-icon :name="f.icon" size="18px" class="vital-tile__icon" />
                      <div class="vital-tile__label ellipsis">{{ tdc(f.label) }}</div>
                      <q-space />
                      <q-badge v-if="statusOf(f.key).label" :color="LEVEL_COLORS[statusOf(f.key).level]" class="vital-tile__badge">
                        {{ tdc(statusOf(f.key).label) }}
                      </q-badge>
                    </div>

                    <s-input
                      v-model="values[f.key]"
                      type="number"
                      :step="f.step"
                      :min="limit(f.key)?.min"
                      :max="limit(f.key)?.max"
                      :suffix="limit(f.key)?.unit || undefined"
                      dense
                      input-class="vital-tile__value"
                      :error="!!errors[f.key]"
                      :error-message="errors[f.key]"
                      @update:model-value="checkField(f.key)"
                    />

                    <div v-if="f.choices" class="q-mt-xs">
                      <q-btn-toggle
                        v-model="values[f.choices.key]"
                        size="sm" no-caps dense unelevated flat
                        toggle-color="primary"
                        :options="f.choices.options.map(o => ({ value: o.value, label: tdc(o.label) }))"
                      />
                    </div>

                    <div v-if="previousOf(f.key) !== null" class="vital-tile__previous">
                      {{ tdc('Previous') }}: {{ previousOf(f.key) }} {{ limit(f.key)?.unit || '' }}
                      <span v-if="deltaOf(f.key)" :class="deltaOf(f.key) > 0 ? 'text-orange-8' : 'text-blue-7'">
                        <q-icon :name="deltaOf(f.key) > 0 ? 'arrow_upward' : 'arrow_downward'" size="12px" />{{ Math.abs(deltaOf(f.key)) }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- clinical assessment -->
            <div class="vitals-section-title"><q-icon name="psychology" size="18px" /> {{ tdc('Clinical assessment') }}</div>
            <div class="row q-col-gutter-sm">
              <div class="col-12 col-sm-6">
                <div class="vital-tile" :class="`vital-tile--${statusOf('dor').level}`" data-test="vital-dor">
                  <div class="row items-center no-wrap">
                    <q-icon name="sentiment_dissatisfied" size="18px" class="vital-tile__icon" />
                    <div class="vital-tile__label">{{ tdc('Pain (0-10)') }}</div>
                    <q-space />
                    <span class="text-h6 q-mr-xs">{{ values.dor ?? '-' }}</span>
                    <q-badge v-if="statusOf('dor').label" :color="LEVEL_COLORS[statusOf('dor').level]">{{ tdc(statusOf('dor').label) }}</q-badge>
                  </div>
                  <q-slider v-model="values.dor" :min="0" :max="10" :step="1" markers snap label :color="LEVEL_COLORS[statusOf('dor').level] || 'primary'" />
                </div>
              </div>
              <div class="col-12 col-sm-6">
                <div class="vital-tile">
                  <div class="row items-center no-wrap q-mb-xs">
                    <q-icon name="visibility" size="18px" class="vital-tile__icon" />
                    <div class="vital-tile__label">{{ tdc('Level of consciousness') }}</div>
                  </div>
                  <q-btn-toggle
                    v-model="values.estado_consciencia"
                    size="sm" no-caps dense unelevated spread
                    toggle-color="primary"
                    :options="CONSCIOUSNESS.map(o => ({ value: o.value, label: tdc(o.label) }))"
                    data-test="vital-estado_consciencia"
                  />
                </div>
              </div>
              <div class="col-12">
                <s-input v-model="values.observacao" type="textarea" autogrow label="Notes" data-test="vital-observacao" />
              </div>
              <!-- earlier records of this patient: the author may correct one within the edit window -->
              <div v-if="(ctx?.history || []).length" class="col-12" data-test="vital-signs-history">
                <div class="text-subtitle2 q-mb-xs">{{ tdc('Earlier records') }}</div>
                <div
                  v-for="record in ctx.history"
                  :key="record.id"
                  class="row items-center q-py-xs"
                  :data-test="`vital-history-${record.id}`"
                >
                  <div class="col">{{ dateTimeOf(record.created_at) }} · {{ record.tipo }}</div>
                  <s-btn
                    v-if="record.editable && editingId !== record.id"
                    flat dense no-caps size="sm" color="primary" icon="edit"
                    :label="tdc('Edit this record')"
                    data-test="vital-history-edit"
                    @click="editRecord(record)"
                  >
                    <s-tooltip>{{ tdc('Edit this record') }}</s-tooltip>
                  </s-btn>
                  <span v-else-if="editingId === record.id" class="text-caption text-primary">{{ tdc('Editing') }}</span>
                  <span v-else class="text-caption text-grey-7">{{ tdc('Not editable') }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- ============ calculations, live ============ -->
          <div class="col-12 col-md-4">
            <div class="vitals-panel" data-test="vital-signs-calculations">
              <div class="vitals-section-title q-mt-none"><q-icon name="calculate" size="18px" /> {{ tdc('Calculations') }}</div>

              <div v-for="calc in calculations" :key="calc.key" class="vitals-calc" :data-test="`calc-${calc.key}`">
                <div>
                  <div class="text-caption text-grey-7">{{ tdc(calc.label) }}</div>
                  <div class="text-h6">{{ calc.value ?? '-' }} <span class="text-caption">{{ calc.value !== null ? calc.unit : '' }}</span></div>
                </div>
                <q-badge v-if="calc.status" :color="LEVEL_COLORS[calc.status.level]">{{ tdc(calc.status.label) }}</q-badge>
              </div>

              <div class="vitals-section-title q-mt-md"><q-icon name="notification_important" size="18px" /> {{ tdc('Alerts') }}</div>
              <div v-if="!alerts.length" class="text-caption text-grey-6" data-test="vital-signs-no-alerts">
                {{ tdc('No values outside the normal range.') }}
              </div>
              <div v-for="a in alerts" :key="a.key" class="vitals-alert" :class="`vitals-alert--${a.level}`" data-test="vital-signs-alert">
                <q-icon :name="a.level === 'critical' ? 'error' : 'warning'" size="16px" />
                <span>{{ tdc(a.field) }}: {{ tdc(a.label) }}</span>
              </div>

              <div v-if="ctx.previous" class="row items-center q-mt-md">
                <div class="text-caption text-grey-6 col">
                  <template v-if="editingId">{{ tdc('Editing the record of') }} {{ dateTimeOf(ctx.previous.created_at) }}</template>
                  <template v-else>{{ tdc('Previous record') }}: {{ dateTimeOf(ctx.previous.created_at) }}</template>
                </div>
              </div>
              <div class="text-caption text-grey-6 q-mt-sm">
                {{ tdc('Reference values for adults. They support, and never replace, clinical judgement.') }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <VitalSignsCharts v-else-if="ctx && tab === 'charts'" :paciente-id="String(ctx.patient.id)" mode="grouped" />
      <VitalSignsCharts v-else-if="ctx && tab === 'all'" :paciente-id="String(ctx.patient.id)" mode="all" />

      <!-- "Save and print": the print dialog (preview, printer, paper) of the
           record just saved; the page hears "saved" when it closes -->
      <s-print-dialog v-model="printOpen" document="saude.vital_signs" :object-id="printId" />

      <template #footer>
        <s-btn flat :label="tdc('Cancel')" @click="open = false">
          <s-tooltip>{{ tdc('Close without saving') }}</s-tooltip>
        </s-btn>
        <s-btn
          v-if="tab === 'record'"
          color="primary" icon="save" unelevated
          :label="editingId ? tdc('Save changes') : tdc('Save vital signs')"
          :loading="saving && !printing"
          :disable="!canSave"
          data-test="vital-signs-save"
          @click="save()"
        >
          <s-tooltip>{{ tdc('Save the vital signs') }}</s-tooltip>
        </s-btn>
        <s-btn
          v-if="tab === 'record' && canPrint"
          color="primary" icon="print" unelevated
          :label="tdc('Save and print')"
          :loading="saving && printing"
          :disable="!canSave"
          data-test="vital-signs-save-print"
          @click="save({ print: true })"
        >
          <s-tooltip>{{ tdc('Save the vital signs and print them (half an A6 sheet)') }}</s-tooltip>
        </s-btn>
      </template>
    </s-modal-card>
  </q-dialog>
</template>

<script setup>
// "Record vital signs" from a dashboard queue row (saude/dashboard.py
// _RECORD_VITALS, registered in pages/health/dashboard/dashboard.js). The row
// is the appointment: GET dadovitals/intake/ brings the patient, the doctor,
// the professional signed in, the previous record and the limits - only the
// vital signs are typed. POST dadovitals/ stores them; the server sets the
// professional, the patient and the consultation (vital_signs_service).
// Status colours and calculations are decision support, not a diagnosis.
import { computed, reactive, ref, watch } from 'vue'
import { HTTPAuth, url, tdc, displayValue, AlertSuccess, useUserStore } from 'quasar_resaas'
import { nextField } from './fieldCycle'
import VitalSignsCharts from './VitalSignsCharts.vue'
import {
  TIPOS, CONSCIOUSNESS, SECTIONS, MEASURED, LEVEL_COLORS, UNITS,
  num, round, vitalStatus, vitalCalculations, vitalAlerts, toDisplay, toStored
} from './vitalSigns'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // the dashboard row: { id: <Agenda id>, paciente_id, patient, ... }
  context: { type: Object, default: null },
  // without an appointment row (the patient header): the patient; the server
  // uses today's open appointment of this patient when there is one
  patientId: { type: [String, Number], default: null },
  action: { type: Object, default: null }
})
const emit = defineEmits(['update:modelValue', 'saved'])

const open = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

// "Record" (the form) or "Charts" (earlier records; view_dadovital - UX only,
// the backend checks it again). Every opening starts on "Record".
const User = useUserStore()
const tab = ref('record')
const canSeeCharts = computed(() => User.can('view_dadovital'))
// printing the record (saude/documents.py "saude.vital_signs") needs view_dadovital
const canPrint = computed(() => User.can('view_dadovital'))
watch(() => props.modelValue, (isOpen) => { if (isOpen) tab.value = 'record' })

// ------------------------------------------------------------ definitions
// definitions, reference bands and calculations: ./vitalSigns.js (shared)

// ------------------------------------------------------------ state
const loading = ref(false)
const loadError = ref(null)
const saving = ref(false)
const ctx = ref(null)
const tipo = ref('triagem')
const values = reactive({})
const errors = reactive({})
// id of the record being corrected ("Edit last record"); null = a new record
const editingId = ref(null)
const canEditPrevious = computed(() => !!ctx.value?.previous?.editable && User.can('change_dadovital'))

const patient = computed(() => ctx.value?.patient?.person || null)

function blank() {
  for (const key of Object.keys(values)) delete values[key]
  for (const key of Object.keys(errors)) delete errors[key]
  values.temperatura_local = 'axilar'
  values.glicemia_momento = 'aleatoria'
  values.dor = null
  values.estado_consciencia = null
  values.observacao = ''
}

async function load() {
  const agendaId = props.context?.id
  const params = agendaId ? { agenda: agendaId } : props.patientId ? { paciente: props.patientId } : null
  if (!params) return
  blank()
  editingId.value = null
  ctx.value = null
  loadError.value = null
  loading.value = true
  try {
    const { data } = await HTTPAuth.get(url({ type: 'u', url: 'health/dadovitals/intake/', params }))
    ctx.value = data
    tipo.value = data.tipo || 'triagem'
  } catch (error) {
    loadError.value = error?.response?.data?.error?.message || tdc('Could not load the appointment.')
  } finally {
    loading.value = false
  }
}

watch(() => [props.modelValue, props.context?.id, props.patientId], ([isOpen]) => { if (isOpen) load() }, { immediate: true })

// ------------------------------------------------------------ helpers
// the backend limits are in the stored unit: the height's are converted to cm
const limit = (key) => {
  const range = ctx.value?.limits?.[key] || null
  if (!range || key !== 'altura') return range
  return { ...range, min: toDisplay(key, range.min), max: toDisplay(key, range.max), unit: UNITS.altura }
}

function initials(name) {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'
}
function timeOf(iso) { return iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '' }
function dateTimeOf(iso) { return ds(iso) || '-' }

function previousOf(key) {
  if (editingId.value) return null
  const value = ctx.value?.previous?.[key]
  return value === null || value === undefined ? null : toDisplay(key, Number(value))
}
function deltaOf(key) {
  const now = num(values[key])
  const before = previousOf(key)
  if (now === null || before === null) return null
  const delta = round(now - before, 2)
  return delta === 0 ? null : delta
}

function checkField(key) {
  const value = num(values[key])
  const range = limit(key)
  if (value === null || !range) {
    delete errors[key]
    return
  }
  if (value < range.min || value > range.max) {
    errors[key] = `${tdc('Out of range')}: ${range.min}–${range.max} ${range.unit || ''}`.trim()
  } else {
    delete errors[key]
  }
  if (key === 'ta_sistolica' || key === 'ta_diastolica') checkPressure()
}

function checkPressure() {
  const sys = num(values.ta_sistolica)
  const dia = num(values.ta_diastolica)
  if (sys !== null && dia !== null && dia >= sys) {
    errors.ta_diastolica = tdc('The diastolic pressure must be lower than the systolic.')
  } else if (errors.ta_diastolica === tdc('The diastolic pressure must be lower than the systolic.')) {
    delete errors.ta_diastolica
  }
}

function statusOf(key) {
  if (errors[key]) return { level: 'none', label: '' }
  return vitalStatus(key, values)
}

// the calculations use the stored unit (the height in metres, values.altura is in cm)
const calculations = computed(() => vitalCalculations({ ...values, altura: toStored('altura', num(values.altura)) }))
const alerts = computed(() => vitalAlerts(values, calculations.value, statusOf))

// ------------------------------------------------------------ edit the last record
function editPrevious() {
  editRecord(ctx.value?.previous)
}

// fills the form with an earlier record (the last one or one from the history list)
function editRecord(previous) {
  if (!previous) return
  blank()
  for (const key of MEASURED) {
    const value = previous[key]
    values[key] = value === null || value === undefined ? null : toDisplay(key, Number(value))
  }
  if (previous.temperatura_local) values.temperatura_local = previous.temperatura_local
  if (previous.glicemia_momento) values.glicemia_momento = previous.glicemia_momento
  values.estado_consciencia = previous.estado_consciencia || null
  values.observacao = previous.observacao || ''
  if (previous.tipo) tipo.value = previous.tipo
  for (const key of MEASURED) checkField(key)
  editingId.value = previous.id
}

function newRecord() {
  blank()
  editingId.value = null
  tipo.value = ctx.value?.tipo || 'triagem'
}

// ------------------------------------------------------------ save
const hasMeasurement = computed(() =>
  MEASURED.some(key => num(values[key]) !== null) || !!values.estado_consciencia
)
const canSave = computed(() => !!ctx.value && hasMeasurement.value && !Object.keys(errors).length && !saving.value)

function payload() {
  if (editingId.value) return editPayload()
  const body = ctx.value.agenda
    ? { agenda: ctx.value.agenda.id, tipo: tipo.value }
    : { paciente: ctx.value.patient.id, tipo: tipo.value }
  for (const key of MEASURED) {
    const value = toStored(key, num(values[key]))
    if (value !== null) body[key] = value
  }
  if (body.temperatura !== undefined) body.temperatura_local = values.temperatura_local
  if (body.glicemia !== undefined) body.glicemia_momento = values.glicemia_momento
  if (values.estado_consciencia) body.estado_consciencia = values.estado_consciencia
  if (values.observacao?.trim()) body.observacao = values.observacao.trim()
  return body
}

// a correction sends every value (null clears one that was removed) and never
// the patient or the appointment (the backend refuses moving the record)
function editPayload() {
  const body = { tipo: tipo.value }
  for (const key of MEASURED) body[key] = toStored(key, num(values[key]))
  body.temperatura_local = values.temperatura_local
  body.glicemia_momento = values.glicemia_momento
  body.estado_consciencia = values.estado_consciencia || null
  body.observacao = values.observacao?.trim() || ''
  return body
}

// ------------------------------------------------------------ keyboard
// Enter and Tab: the next input (Shift: the previous), wrapping around; the
// buttons, toggles and slider are skipped. Shift+Enter in the notes is a new line.
const recordArea = ref(null)
function onFieldKey(event) {
  if (event.key !== 'Enter' && event.key !== 'Tab') return
  if (event.key === 'Enter' && event.shiftKey && event.target?.tagName === 'TEXTAREA') return
  const target = nextField(recordArea.value, event.target, event.shiftKey && event.key === 'Tab' ? -1 : 1)
  if (!target) return
  event.preventDefault()
  target.focus()
  target.select?.()
}

// ------------------------------------------------------------ save (and print)
const printing = ref(false)
const printOpen = ref(false)
const printId = ref(null)
let savedWhilePrinting = null
// the print dialog closed: now the page may react to the save (it may close this dialog)
watch(printOpen, (isOpen) => {
  if (isOpen || !savedWhilePrinting) return
  emit('saved', savedWhilePrinting)
  savedWhilePrinting = null
})
async function save({ print = false } = {}) {
  if (!canSave.value) return
  saving.value = true
  printing.value = print
  try {
    const { data } = editingId.value
      ? await HTTPAuth.patch(url({ type: 'u', url: `health/dadovitals/${editingId.value}/` }), payload())
      : await HTTPAuth.post(url({ type: 'u', url: 'health/dadovitals/' }), payload())
    AlertSuccess(editingId.value ? tdc('Vital signs updated.') : tdc('Vital signs recorded.'))
    const recordId = data?.id || editingId.value
    if (print && recordId) {
      savedWhilePrinting = data
      printId.value = recordId
      printOpen.value = true
    } else {
      emit('saved', data)
    }
  } catch (error) {
    // field errors stay on their tiles; the message goes through the alert funnel
    const details = error?.response?.data?.error?.details || {}
    for (const [key, messages] of Object.entries(details)) errors[key] = tdc([].concat(messages)[0])
  } finally {
    saving.value = false
    printing.value = false
  }
}
</script>

<style scoped>
.vitals-context {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(25, 118, 210, 0.06);
  border: 1px solid rgba(25, 118, 210, 0.14);
}
.vitals-context__avatar {
  background: var(--q-primary);
  color: #fff;
  font-weight: 600;
}
.vitals-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 0 8px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .06em;
  text-transform: uppercase;
  opacity: .75;
}

/* a section title with buttons: only the label keeps the muted uppercase
   look, the buttons stay at full contrast */
.vitals-section-title--actions {
  opacity: 1;
  text-transform: none;
  letter-spacing: 0;
}
.vitals-section-title__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  letter-spacing: .06em;
  text-transform: uppercase;
  opacity: .75;
}
.vital-tile {
  height: 100%;
  padding: 10px 12px 6px;
  border-radius: 12px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-left: 4px solid rgba(0, 0, 0, 0.12);
  background: rgba(0, 0, 0, 0.015);
  transition: border-color .2s, background .2s, box-shadow .2s;
}
.vital-tile:focus-within {
  box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.25);
}
.vital-tile--normal { border-left-color: var(--q-positive); }
.vital-tile--attention { border-left-color: #f9a825; background: rgba(249, 168, 37, 0.06); }
.vital-tile--warning { border-left-color: #ef6c00; background: rgba(239, 108, 0, 0.07); }
.vital-tile--critical { border-left-color: var(--q-negative); background: rgba(193, 0, 21, 0.07); }
.vital-tile__icon { opacity: .7; margin-right: 6px; }
.vital-tile__label { font-size: 12px; opacity: .8; }
.vital-tile__badge { margin-left: 6px; }
.vital-tile :deep(.vital-tile__value) {
  font-size: 22px;
  font-weight: 600;
}
.vital-tile__previous {
  font-size: 11px;
  opacity: .7;
  padding-bottom: 2px;
}
.vitals-panel {
  position: sticky;
  top: 0;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  background: rgba(0, 0, 0, 0.02);
}
.vitals-calc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px dashed rgba(0, 0, 0, 0.08);
}
.vitals-alert {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 12px;
}
.vitals-alert--attention { background: rgba(249, 168, 37, 0.14); }
.vitals-alert--warning { background: rgba(239, 108, 0, 0.14); }
.vitals-alert--critical { background: rgba(193, 0, 21, 0.14); }

.body--dark .vital-tile,
.body--dark .vitals-panel { border-color: rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.03); }
.body--dark .vitals-calc { border-bottom-color: rgba(255, 255, 255, 0.12); }
</style>
