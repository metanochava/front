
<template>
  <q-page class="q-pa-sm">
    <s-pdf-render
      v-model="ReceitamedicaStore.showPdf"
      :src="ReceitamedicaStore.pdf"
      :title="tdc('Medical prescription')"
    />
    <!-- in edit the route id is the prescription, not the patient: the header gets the patient passed in -->
    <PacienteHeader v-if="!isEdit || editPatientId" :patient-id="isEdit ? editPatientId : null" />

    <q-banner v-if="isEdit && ReceitamedicaStore.row && !editable" dense class="bg-grey-3 text-dark q-mb-md" data-test="prescription-read-only">
      <q-icon name="lock" size="16px" />
      {{ tdc('Only the person who created this prescription can edit it, within 24 hours of its creation.') }}
    </q-banner>

    <div class="prescription-banner">
        <table width="100%">
          <tr>
            <td width="80" align="center">
              <span class="rx-symbol"> ℞ </span>
            </td>

            <td align="center">
              <div class="banner-title">
                {{ tdc('Medical prescription').toUpperCase() }}
              </div>

              <div class="banner-subtitle">
                {{ tdc('Prescription issued by a qualified healthcare professional') }}
              </div>
            </td>

            <td width="80"></td>
          </tr>
        </table>
      </div>

    <!-- read-only when editing a prescription that is not editable: every control inside is disabled -->
    <fieldset :disabled="isEdit && !editable" class="rx-fieldset" style="border: 0; padding: 0; margin: 0; min-width: 0">
    <div class="row q-col-gutter-md">

      <!-- ESQUERDA -->
      <div class="col-md-5 col-sm-12 col-xs-12">

        <s-card flat class="q-pa-md">

          <div class="row items-center q-mb-md">
            <div class="text-h6">
              {{ tdc('Medication') }}
            </div>

            <q-space />

            <s-btn
              color="primary"
              icon="add"
              :label="tdc('New medication')"
              @click="showMedicamentoDialog = true"
            />
          </div>

          <s-select
            v-model="item.medicamento"
            :label="tdc('Medication')"
            relation="health.Medicamento"
            use-input
            emit-value
            map-options
            :options="medicamentoOptions"
            @filter="filterMedicamentos"
          />

          <div v-if="defaultsSource" class="text-caption q-mt-xs" style="opacity: .7" data-test="prescription-defaults-source">
            <q-icon name="auto_fix_high" size="14px" />
            {{ defaultsSource === 'last_prescription'
              ? tdc('Dosage and quantity filled in from the last prescription of this medication.')
              : tdc('Filled in from the medication catalogue.') }}
          </div>

          <s-input
            v-model="item.dosagem"
            :label="tdc('Dosage')"
            class="q-mt-sm"
            data-test="prescription-dosage"
          />

          <s-input
            v-model="item.quantidade"
            :label="tdc('Quantity')"
            class="q-mt-sm"
            data-test="prescription-quantity"
          />

          <s-editor
            v-model="item.observacao"
            :label="tdc('Observation')"
            class="q-mt-sm"
            min-height="100px"
          />

          <div class="row justify-end q-mt-md">
            <s-btn
              color="primary"
              icon="add"
              :label="tdc('Add')"
              @click="addItem"
            />
          </div>

        </s-card>

      </div>

      <!-- DIREITA -->
      <div class="col-md-7 col-sm-12 col-xs-12">

        <s-card flat class="q-pa-md">

          <div class="text-h6 q-mb-md">
            {{ tdc('Prescription medications') }}
          </div>

          <q-list bordered separator v-if="items.length">

            <q-item
              v-for="(row, index) in items"
              :key="index"
            >
              <q-item-section>

                <q-item-label class="text-weight-bold">
                  {{ row.medicamento_label }}
                </q-item-label>

                <q-item-label caption>
                  {{ tdc('Dosage') }}: {{ row.dosagem || '-' }}
                </q-item-label>

                <q-item-label caption>
                  {{ tdc('Quantity') }}: {{ row.quantidade || '-' }}
                </q-item-label>

                <q-item-label
                  v-if="row.observacao"
                  caption
                >
                  {{ tdc('Observation') }}:
                  <span v-html="sanitizeClinicalHtml(row.observacao)"></span>
                </q-item-label>

              </q-item-section>

              <q-item-section side>
                <s-btn
                  flat
                  round
                  color="negative"
                  icon="delete"
                  @click="removeItem(index)"
                />
              </q-item-section>

            </q-item>

          </q-list>

          <div
            v-else
            class="text-grey text-center q-pa-lg"
          >
            {{ tdc('No medication added.') }}
          </div>

          <div class="row justify-end q-mt-md">

            <s-btn
              flat
              color="grey"
              :label="tdc('Cancel')"
              @click="router.back()"
            />

            <s-btn
              color="primary"
              :icon="isEdit ? 'edit' : 'save'"
              :label="isEdit ? tdc('Edit prescription') : tdc('Save prescription')"
              :loading="saving"
              :disable="!items.length"
              @click="saveReceita"
            />

          </div>

        </s-card>

      </div>

    </div>

    <!-- MODAL NOVO MEDICAMENTO -->
    <q-dialog v-model="showMedicamentoDialog" persistent>
      <s-modal-card :title="tdc('New medication')" width="600px">
        <s-input
          v-model="medicamento.codigo"
          :label="tdc('Code')"
        />

        <s-input
          v-model="medicamento.descricao"
          :label="tdc('Description')"
          class="q-mt-sm"
        />

        <s-input
          v-model="medicamento.principio_ativo"
          :label="tdc('Active ingredient')"
          class="q-mt-sm"
        />

        <s-input
          v-model="medicamento.forma_farmaceutica"
          :label="tdc('Pharmaceutical form')"
          class="q-mt-sm"
        />

        <s-input
          v-model="medicamento.dosagem"
          :label="tdc('Dosage')"
          class="q-mt-sm"
        />

        <s-input
          v-model="medicamento.quantidade"
          :label="tdc('Quantity')"
          class="q-mt-sm"
        />

        <s-editor
          v-model="medicamento.observacao"
          :label="tdc('Observation')"
          class="q-mt-sm"
          min-height="100px"
        />

        <template #footer>
          <s-btn
                      flat
                      :label="tdc('Cancel')"
                      color="grey"
                      @click="showMedicamentoDialog = false"
                    />

                    <s-btn
                      color="primary"
                      icon="save"
                      :label="tdc('Save')"
                      :loading="savingMedicamento"
                      @click="saveMedicamento"
                    />

        </template>
      </s-modal-card>
    </q-dialog>

    </fieldset>
  </q-page>
</template>

<style scoped>
/* day / night: the theme's primary colour, a light tint of it as background */
.prescription-banner {
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
  border: 2px solid var(--q-primary);
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 20px;
}

.rx-symbol {
  font-size: 48px;
  color: var(--q-primary);
  font-weight: bold;
}

.banner-title {
  font-size: 26px;
  font-weight: bold;
  color: var(--q-primary);
  letter-spacing: 2px;
}

.banner-subtitle {
  font-size: 12px;
  opacity: .7;
  margin-top: 4px;
}

.body--dark .prescription-banner {
  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
}
</style>



<script setup>


import { useReceitamedicaStore } from './receitamedicaStore'


const ReceitamedicaStore = useReceitamedicaStore()

function afterSave(item) {
  ReceitamedicaStore.changed(item)
  ReceitamedicaStore.getPdf(item.id)
  ReceitamedicaStore.showPdf = true
  ReceitamedicaStore.loadData()
}
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { HTTPAuth, url, tdc, rawValue, useUserStore } from 'quasar_resaas'
import { canEditDocument } from '../components/documentEditPolicy'
import PacienteHeader from './../paciente/PacienteHeaderPage.vue'
import { usePacienteStore } from './../paciente/pacienteStore'
import { sanitizeClinicalHtml } from '../components/clinicalHtml'


const Paciente = usePacienteStore()

const route = useRoute()
const router = useRouter()

// /change_receitamedica/:id edits an existing prescription: author only, within 24 h
// (UX; the backend answers 403 / 409 otherwise)
const isEdit = computed(() => !!route.params.id)
const User = useUserStore()
const editable = computed(() => !isEdit.value || canEditDocument(ReceitamedicaStore.row, User.data?.id))

// ids of the items the prescription had when it was loaded (to delete the removed ones on save)
let originalIds = []

// the patient of the prescription being edited (its consultation's patient), for the header
const editPatientId = ref(null)

const saving = ref(false)
const savingMedicamento = ref(false)



const items = ref([])

const medicamentoOptions = ref([])

const showMedicamentoDialog = ref(false)

const item = ref({
  medicamento: null,
  medicamento_label: '',
  quantidade: '',
  dosagem: '',
  observacao: ''
})

const medicamento = ref({
  codigo: '',
  descricao: '',
  principio_ativo: '',
  forma_farmaceutica: '',
  dosagem: '',
  quantidade: '',
  observacao: ''
})

onMounted(async () => {
  await loadMedicamentos()
  if (isEdit.value) await loadExisting()
})

// the prescription and its items, for editing (the medication labels come from the options above)
async function loadExisting() {
  const id = route.params.id
  await ReceitamedicaStore.getById(id, { force: true })

  // the prescription's patient comes with it (its consultation's patient, read only in the serializer)
  editPatientId.value = rawValue(ReceitamedicaStore.row?.paciente) || null

  const { data } = await HTTPAuth.get(
    url({ type: 'u', url: 'health/itemreceitas/', params: { receita: id, page_size: 200 } })
  )
  const list = data.results || data
  originalIds = list.map(row => row.id)
  items.value = list.map(row => ({
    id: row.id,
    // READ shape {id, value, label}: the medication's name comes with the item
    medicamento: rawValue(row.medicamento),
    medicamento_label: row.medicamento?.label || '',
    quantidade: row.quantidade,
    dosagem: row.dosagem,
    observacao: row.observacao
  }))
}

async function loadMedicamentos(search = '') {
  const { data } = await HTTPAuth.get(
    url({
      type: 'u',
      url: 'django_resaas/relations/',
      params: {
        model: 'health.Medicamento',
        search
      }
    })
  )

  medicamentoOptions.value = data.map(row => ({
    label: row.label,
    value: row.value || row.id
  }))
}

function filterMedicamentos(val, update) {
  update(async () => {
    await loadMedicamentos(val)
  })
}

// ---------------- prefill on medication choice ----------------
// GET medicamentos/{id}/prescription_defaults/: the dosage and quantity of the
// last prescription of this medication (else the catalogue dosage). A value
// the doctor already typed is never replaced; a value this prefill put there
// is, when another medication is chosen.
const defaultsSource = ref(null)
let prefilled = { dosagem: '', quantidade: '' }

async function prefillFor(medicamentoId) {
  defaultsSource.value = null
  if (!medicamentoId) return
  try {
    const { data } = await HTTPAuth.get(url({ type: 'u', url: `health/medicamentos/${medicamentoId}/prescription_defaults/` }))
    if (String(item.value.medicamento) !== String(medicamentoId)) return   // changed meanwhile
    for (const field of ['dosagem', 'quantidade']) {
      const current = item.value[field] || ''
      if (data[field] && (!current || current === prefilled[field])) item.value[field] = data[field]
    }
    prefilled = { dosagem: data.dosagem || '', quantidade: data.quantidade || '' }
    defaultsSource.value = data.source || null
  } catch {
    // no prefill: the doctor types them
  }
}

watch(() => item.value.medicamento, (id) => prefillFor(id))

function addItem() {
  if (!item.value.medicamento) return

  const selected = medicamentoOptions.value.find(
    x => String(x.value) === String(item.value.medicamento)
  )

  items.value.push({
    medicamento: item.value.medicamento,
    medicamento_label: selected?.label || 'Medicamento',
    quantidade: item.value.quantidade,
    dosagem: item.value.dosagem,
    observacao: item.value.observacao
  })


  item.value = {
    medicamento: null,
    medicamento_label: '',
    quantidade: '',
    dosagem: '',
    observacao: ''
  }
  prefilled = { dosagem: '', quantidade: '' }
  defaultsSource.value = null
}

function removeItem(index) {
  items.value.splice(index, 1)
}

async function saveMedicamento() {
  savingMedicamento.value = true

  try {
    const { data } = await HTTPAuth.post(
      url({
        type: 'u',
        url: 'health/medicamentos/'
      }),
      medicamento.value
    )

    showMedicamentoDialog.value = false

    medicamentoOptions.value.push({
      label: data.descricao,
      value: data.id
    })

    item.value.medicamento = data.id

    medicamento.value = {
      codigo: '',
      descricao: '',
      principio_ativo: '',
      forma_farmaceutica: '',
      dosagem: '',
      quantidade: '',
      observacao: ''
    }

  } finally {
    savingMedicamento.value = false
  }
}

// edit: the prescription header has no field to change, so saving applies the items:
// the removed ones are deleted, the new ones are added
async function updateReceita() {
  saving.value = true

  try {
    const id = route.params.id
    const kept = items.value.filter(row => row.id).map(row => row.id)

    for (const itemId of originalIds) {
      if (!kept.includes(itemId)) {
        await HTTPAuth.delete(url({ type: 'u', url: `health/itemreceitas/${itemId}/` }))
      }
    }

    for (const row of items.value.filter(row => !row.id)) {
      await HTTPAuth.post(
        url({ type: 'u', url: 'health/itemreceitas/' }),
        {
          receita: id,
          medicamento: row.medicamento,
          quantidade: row.quantidade,
          dosagem: row.dosagem,
          observacao: row.observacao
        }
      )
    }

    originalIds = kept
    afterSave(ReceitamedicaStore.row)

  } catch {
    // the alert funnel (HTTPAuth interceptor) shows the refusal
  } finally {
    saving.value = false
  }
}

async function saveReceita() {
  if (isEdit.value) return updateReceita()

  saving.value = true

  try {
    const receitaRes = await HTTPAuth.post(
      url({
        type: 'u',
        url: 'health/receitamedicas/'
      }),
      {
        paciente: Paciente.row.id
      }
    )

    const receita = receitaRes.data

    for (const row of items.value) {
      await HTTPAuth.post(
        url({
          type: 'u',
          url: 'health/itemreceitas/'
        }),
        {
          receita: receita.data.id,
          medicamento: row.medicamento,
          quantidade: row.quantidade,
          dosagem: row.dosagem,
          observacao: row.observacao
        }
      )
    }

    afterSave(receita.data)

  } catch {
    // e.g. 409 consultation_required ("start the consultation first"): the
    // message goes through the alert funnel (HTTPAuth interceptor)
  } finally {
    saving.value = false
  }
}
</script>

