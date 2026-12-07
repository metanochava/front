<template>
  <q-page class="q-pa-sm">

    <s-pdf-render
      v-model="Relatoriomedico.showPdf"
      :src="Relatoriomedico.pdf"
      :title="tdc('Medical report')"
    />

    <PacienteHeader />

    <div class="prescription-banner">
      <table width="100%">
        <tr>

          <td width="80" align="center">
            <q-icon
              name="description"
              size="54px"
              color="primary"
            />
          </td>

          <td align="center">

            <div class="banner-title">
              {{ tdc('Medical report').toUpperCase() }}
            </div>

            <div class="banner-subtitle">
              {{ tdc('Clinical document prepared by the attending physician') }}
            </div>

          </td>

          <td width="80"></td>

        </tr>
      </table>
    </div>

    <div
      v-if="Relatoriomedico.loading"
      class="flex flex-center q-pa-xl"
    >
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
    </div>

    <s-card
      v-else
      flat
      bordered
    >

      <div class="q-pa-lg">

        <div class="row q-col-gutter-lg">

          <!-- FORMULÁRIO -->
          <div class="col-md-8">

            <!-- what the report is for: printed under the patient on the PDF -->
            <s-input
              v-model="Relatoriomedico.form.purpose"
              dense
              outlined
              class="q-mb-md"
              :label="tdc('Purpose')"
              :placeholder="tdc('e.g. Referral, insurer, at the patient\'s request')"
              maxlength="200"
              data-test="medical-report-purpose"
            />

            <s-editor
              v-model="Relatoriomedico.form.resumo"
              :label="tdc('Clinical report')"
              min-height="500px"
            />

          </div>

          <!-- RESUMO -->
          <div class="col-md-4">

            <q-card
              flat
              bordered
            >

              <q-card-section>

                <div class="text-subtitle1 text-weight-bold">
                  {{ tdc('Summary') }}
                </div>

                <q-separator class="q-my-md"/>

                <div>

                  <strong>{{ tdc('Patient') }}</strong>

                  <br>

                  {{ Paciente.row?.person?.full_name }}

                </div>

                <br>

                <div>

                  <strong>{{ tdc('NID') }}</strong>

                  <br>

                  {{ Paciente.row?.nid }}

                </div>

                <br>

                <div>

                  <strong>{{ tdc('Doctor') }}</strong>

                  <br>

                  {{ Paciente.row?.consulta?.employee_label || '-' }}

                </div>

              </q-card-section>

            </q-card>

          </div>

        </div>

      </div>

      <q-separator/>

      <q-card-actions align="right">

        <s-btn
          flat
          color="grey"
          :label="tdc('Cancel')"
        />

        <s-btn
          color="primary"
          :icon="route.params.id ? 'edit' : 'save'"
          :label="route.params.id ? tdc('Edit report') : tdc('Issue report')"
          :loading="Relatoriomedico.saving"
          @click="save"
        />

      </q-card-actions>

    </s-card>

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
import { tdc } from 'quasar_resaas'
import { onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'


import PacienteHeader from './../paciente/PacienteHeaderPage.vue'

import { useRelatoriomedicoStore } from './relatoriomedicoStore'
import { usePacienteStore } from './../paciente/pacienteStore'

const Paciente = usePacienteStore()



const route = useRoute()

const Relatoriomedico = useRelatoriomedicoStore()

async function afterSave(item){

    if(!item?.id) return

    await Relatoriomedico.getPdf(item.id)

    Relatoriomedico.showPdf=true

    await Relatoriomedico.loadData()

}

async function save() {

    Relatoriomedico.form.paciente = Paciente.row.id
    Relatoriomedico.form.state = 'Active'

    const data = await Relatoriomedico.save()

    await afterSave(data.data)

}

async function load(id){

    if(!id){

        Relatoriomedico.resetForm()

        return

    }

    if(String(Relatoriomedico.row?.id)===String(id)){

        Relatoriomedico.form={
            ...Relatoriomedico.row
        }

        return

    }

    await Relatoriomedico.getById(id)

}

async function init(){

    await Relatoriomedico.init()

    await load(route.params.id)

}

watch(

    ()=>route.params.id,

    async(id)=>{

        await load(id)

    }

)


onMounted(init)

</script>
