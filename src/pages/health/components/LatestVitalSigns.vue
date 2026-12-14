<template>
  <s-card flat bordered class="latest-vitals q-mb-md" data-test="latest-vital-signs">
    <q-card-section class="row items-center q-pb-sm">
      <q-icon name="monitor_heart" size="22px" color="primary" class="q-mr-sm" />
      <div>
        <div class="text-subtitle1 text-weight-medium">{{ tdc('Latest vital signs') }}</div>
        <div v-if="record" class="text-caption text-grey-7" data-test="latest-vital-signs-meta">
          {{ whenText }}
          <span v-if="recordedBy"> · {{ tdc('Recorded by') }} {{ recordedBy }}</span>
          <span v-if="record.tipo"> · {{ tdc(displayValue(record.tipo)) }}</span>
        </div>
      </div>
      <q-space />
      <q-badge v-if="record && isOld" color="orange-8" class="q-mr-sm" data-test="latest-vital-signs-old">
        {{ tdc('More than 24 hours ago') }}
      </q-badge>
      <!-- every recorded vital sign over time, in one chart (view_dadovital: UX
           only, GET dadovitals/history/ checks it again) -->
      <s-btn
        v-if="record && canSeeCharts"
        flat round size="md" icon="show_chart"
        data-test="latest-vital-signs-chart"
        @click="chartOpen = true"
      >
        <s-tooltip>{{ tdc('Vital signs chart') }}</s-tooltip>
      </s-btn>
      <!-- the print dialog of this record (saude.vital_signs: half an A6,
           lying down); shown where the page asks for it (the consultation) -->
      <s-print-btn
        v-if="printable && record?.id"
        document="saude.vital_signs"
        :object-id="record.id"
        flat round size="md" icon="print"
        data-test="latest-vital-signs-print"
      />
      <s-btn flat round size="md" icon="refresh" :loading="loading" @click="load">
        <s-tooltip>{{ tdc('Refresh') }}</s-tooltip>
      </s-btn>
    </q-card-section>

    <q-dialog persistent v-model="chartOpen" full-width full-height>
      <s-modal-card :title="tdc('Vital signs chart')" icon="show_chart" fullscreen data-test="latest-vital-signs-chart-dialog" @close="chartOpen = false">
        <VitalSignsCharts v-if="chartOpen" :paciente-id="String(pacienteId)" mode="all" />
      </s-modal-card>
    </q-dialog>

    <q-card-section v-if="loading && !record" class="flex flex-center q-py-lg">
      <q-spinner color="primary" size="32px" />
    </q-card-section>

    <q-card-section v-else-if="forbidden" class="text-grey-7 q-pt-none" data-test="latest-vital-signs-forbidden">
      <q-icon name="lock" size="16px" /> {{ tdc('You are not allowed to see vital signs.') }}
    </q-card-section>

    <q-card-section v-else-if="!record" class="text-grey-7 q-pt-none" data-test="latest-vital-signs-empty">
      {{ tdc('No vital signs recorded for this patient.') }}
    </q-card-section>

    <template v-else>
      <q-card-section class="q-pt-none">
        <div class="row q-col-gutter-sm justify-center">
          <div v-for="item in measurements" :key="item.key" class="col-6 col-sm-4 col-md-3 col-lg-1">
            <div class="vital-chip" :class="`vital-chip--${item.status.level}`" :data-test="`latest-${item.key}`">
              <div class="row items-center no-wrap">
                <q-icon :name="item.icon" size="16px" class="q-mr-xs vital-chip__icon" />
                <span class="vital-chip__label ellipsis">
                  {{ item.sigla }}
                  <!-- the sigla on the card, the full name on hover -->
                  <s-tooltip>{{ tdc(item.label) }}</s-tooltip>
                </span>
              </div>
              <div class="vital-chip__value">
                {{ item.value }} <span class="text-caption">{{ item.unit }}</span>
              </div>
            </div>
          </div>

        </div>
      </q-card-section>
    </template>
  </s-card>
</template>

<script setup>
// The patient's last vital-signs record (DadoVital), for a professional who
// is about to see the patient (e.g. on top of add_consulta). Read only: same
// reference bands and calculations as the recording dialog (./vitalSigns.js).
// GET saude/dadovitals/?paciente=<id> - the backend scopes it to the tenant.
import { computed, ref, watch } from 'vue'
import { HTTPAuth, url, tdc, displayValue, rawValue, useUserStore } from 'quasar_resaas'
import VitalSignsCharts from './VitalSignsCharts.vue'
import {
  SECTIONS, UNITS, FIELD_LABELS, CONSCIOUSNESS, SIGLAS, CALC_SIGLAS,
  num, vitalStatus, vitalCalculations, toDisplay
} from './vitalSigns'

const props = defineProps({
  pacienteId: { type: [String, Number], default: null },
  // a "print" button for the record shown (the consultation pages)
  printable: { type: Boolean, default: false }
})
const emit = defineEmits(['loaded'])

const User = useUserStore()
const canSeeCharts = computed(() => User.can('view_dadovital'))
const chartOpen = ref(false)

const loading = ref(false)
const record = ref(null)
// a 403 is not "no vital signs": say it, so nobody reads it as an empty record
const forbidden = ref(false)

const ICONS = Object.fromEntries(SECTIONS.flatMap(s => s.fields.map(f => [f.key, f.icon])))

async function load() {
  if (!props.pacienteId) {
    record.value = null
    return
  }
  loading.value = true
  forbidden.value = false
  try {
    const { data } = await HTTPAuth.get(url({
      type: 'u',
      url: 'health/dadovitals',
      params: { paciente: props.pacienteId, page_size: 1, ordering: '-created_at' }
    }))
    record.value = (data?.results ?? data ?? [])[0] || null
    emit('loaded', record.value)
  } catch (error) {
    record.value = null
    forbidden.value = error?.response?.status === 403
  } finally {
    loading.value = false
  }
}

watch(() => props.pacienteId, load, { immediate: true })

// the record as plain values (choices come in the {id, value, label} read shape)
const values = computed(() => {
  const r = record.value || {}
  return {
    ...Object.fromEntries(Object.keys(FIELD_LABELS).map(key => [key, num(rawValue(r[key]))])),
    glicemia_momento: rawValue(r.glicemia_momento)
  }
})

// the measurement's name with the qualifier recorded with it (temperature site, glucose moment)
function qualifiedLabel(key) {
  const label = FIELD_LABELS[key]
  if (key === 'temperatura' && record.value?.temperatura_local) {
    return `${label} (${tdc(displayValue(record.value.temperatura_local))})`
  }
  if (key === 'glicemia' && record.value?.glicemia_momento) {
    return `${label} (${tdc(displayValue(record.value.glicemia_momento))})`
  }
  return label
}

// the two pressures are one card ("PA 170/99 mmHg"), so they never split across a grid row
const SEVERITY = ['critical', 'warning', 'attention', 'normal', 'none']
function worstStatus(statuses) {
  return [...statuses].sort((a, b) => SEVERITY.indexOf(a?.level ?? 'none') - SEVERITY.indexOf(b?.level ?? 'none'))[0]
}

const measurements = computed(() => {
  const list = Object.keys(FIELD_LABELS)
    .filter(key => {
      if (key === 'ta_diastolica') return false
      if (key === 'ta_sistolica') {
        return values.value.ta_sistolica !== null || values.value.ta_diastolica !== null
      }
      return values.value[key] !== null
    })
    .map(key => {
      if (key === 'ta_sistolica') {
        const sys = values.value.ta_sistolica
        const dia = values.value.ta_diastolica
        return {
          key,
          label: FIELD_LABELS.ta_sistolica,
          sigla: SIGLAS.ta_sistolica,
          icon: ICONS.ta_sistolica || 'bloodtype',
          value: `${sys !== null ? toDisplay(key, sys) : '-'}/${dia !== null ? toDisplay('ta_diastolica', dia) : '-'}`,
          unit: UNITS.ta_sistolica || 'mmHg',
          status: worstStatus([vitalStatus('ta_sistolica', values.value), vitalStatus('ta_diastolica', values.value)])
        }
      }
      return {
        key,
        label: qualifiedLabel(key),
        sigla: SIGLAS[key] || qualifiedLabel(key),
        icon: ICONS[key] || 'sentiment_dissatisfied',
        value: toDisplay(key, values.value[key]),
        unit: key === 'dor' ? '/10' : (UNITS[key] || ''),
        status: vitalStatus(key, values.value)
      }
    })
  const consciousness = rawValue(record.value?.estado_consciencia)
  if (consciousness) {
    const option = CONSCIOUSNESS.find(o => o.value === consciousness)
    list.push({
      key: 'estado_consciencia', label: 'Level of consciousness', sigla: tdc('Consciousness'), icon: 'visibility',
      value: tdc(option?.label || consciousness), unit: '',
      status: { level: consciousness === 'alerta' ? 'normal' : 'warning', label: '' }
    })
  }
  // the internment flag is recorded with the vital signs too
  if (record.value) {
    list.push({
      key: 'is_internment', label: 'Internment', sigla: tdc('Internment'), icon: 'hotel',
      value: tdc(rawValue(record.value.is_internment) ? 'Yes' : 'No'), unit: '',
      status: { level: 'none', label: '' }
    })
  }
  // the calculated parameters (IMC, PAM, PP, IC, RCA) follow the measurements, same card layout
  for (const c of vitalCalculations(values.value)) {
    if (c.value === null || c.key === 'ideal_weight') continue
    list.push({
      key: `calc-${c.key}`, label: c.label, sigla: CALC_SIGLAS[c.key] || c.label, icon: 'calculate',
      value: c.value, unit: c.unit,
      status: c.status || { level: 'none', label: '' }
    })
  }
  return list
})


const takenAt = computed(() => (record.value?.created_at ? new Date(record.value.created_at) : null))
const isOld = computed(() => !!takenAt.value && Date.now() - takenAt.value.getTime() > 24 * 60 * 60 * 1000)
const whenText = computed(() => ds(record.value?.created_at))
const recordedBy = computed(() => displayValue(record.value?.employee) || null)

defineExpose({ reload: load })
</script>

<style scoped>
.vital-chip {
  height: 100%;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-left: 4px solid rgba(0, 0, 0, 0.14);
  background: rgba(0, 0, 0, 0.015);
}
.vital-chip--normal { border-left-color: var(--q-positive); }
.vital-chip--attention { border-left-color: #f9a825; background: rgba(249, 168, 37, 0.06); }
.vital-chip--warning { border-left-color: #ef6c00; background: rgba(239, 108, 0, 0.07); }
.vital-chip--critical { border-left-color: var(--q-negative); background: rgba(193, 0, 21, 0.07); }
.vital-chip__icon { opacity: .7; }
.vital-chip__label { font-size: 11px; opacity: .8; }
.vital-chip__value { font-size: 18px; font-weight: 600; line-height: 1.3; }
.vital-chip__value { white-space: nowrap; }
.body--dark .vital-chip { border-color: rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.03); }
</style>
