import "./dashboard/dashboard.js"
import { tdc } from 'quasar_resaas'

import { alergiacorrenteRoutes } from './alergiacorrente/alergiacorrenteRoutes'
import { doencacorrenteRoutes } from './doencacorrente/doencacorrenteRoutes'
import { medicacaocorrenteRoutes } from './medicacaocorrente/medicacaocorrenteRoutes'
import { medicamentoRoutes } from './medicamento/medicamentoRoutes'
import { tipoexamemedicoRoutes } from './tipoexamemedico/tipoexamemedicoRoutes'
import { classeexamemedicoRoutes } from './classeexamemedico/classeexamemedicoRoutes'
import { examemedicoRoutes } from './examemedico/examemedicoRoutes'
import { examparameterRoutes } from './examparameter/examparameterRoutes'
import { dadovitalRoutes } from './dadovital/dadovitalRoutes'
import { pedidoexamemedicoRoutes } from './pedidoexamemedico/pedidoexamemedicoRoutes'
import { itempedidoexamemedicoRoutes } from './itempedidoexamemedico/itempedidoexamemedicoRoutes'
import { resultadopedidoexamemedicoRoutes } from './resultadopedidoexamemedico/resultadopedidoexamemedicoRoutes'
import { guiatransferenciaRoutes } from './guiatransferencia/guiatransferenciaRoutes'
import { relatoriomedicoRoutes } from './relatoriomedico/relatoriomedicoRoutes'
import { clinicalsummaryRoutes } from './clinicalsummary/clinicalsummaryRoutes'
import { atestadomedicoRoutes } from './atestadomedico/atestadomedicoRoutes'
import { receitamedicaRoutes } from './receitamedica/receitamedicaRoutes'
import { consultaRoutes } from './consulta/consultaRoutes'
import { pacienteRoutes } from './paciente/pacienteRoutes'
import { myHealthRoutes } from './myhealth/myHealthRoutes'
import { horariomedicoRoutes } from './horariomedico/horariomedicoRoutes'
import { medicoRoutes } from './medico/medicoRoutes'
import { billingRoutes } from './billing/billingRoutes'
import { receptionqueueRoutes } from './receptionqueue/receptionqueueRoutes'

export let saudeRoutes = [
  {
    path: '/view_health_dashboard',
    name: 'view_health_dashboard',
    component: () => import('./DashBoarde.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Health'),
      requiresAuth: true,
      icon: 'dashboard',
      requiredRole: 'view_health_dashboard',
    },
  },
  {
    path: '/dashboard_health_clinica',
    name: 'dashboard_health_clinica',
    component: () => import('./dashboards/ClinicaDashboardPage.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Clinic'),
      requiresAuth: true,
      icon: 'medical_services',
      requiredRole: 'view_dashboard_health_clinica',
    },
  },
  {
    path: '/view_dashboard_health_medicacao',
    name: 'view_dashboard_health_medicacao',
    component: () => import('./dashboards/MedicacaoDashboardPage.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Medication'),
      requiresAuth: true,
      icon: 'medication',
      requiredRole: 'view_dashboard_health_medicacao',
    },
  },
  {
    path: '/view_dashboard_health_documentos_medicos',
    name: 'view_dashboard_health_documentos_medicos',
    component: () => import('./dashboards/DocumentosMedicosDashboardPage.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Medical Documents'),
      requiresAuth: true,
      icon: 'assignment',
      requiredRole: 'view_dashboard_health_documentos_medicos',
    },
  },
  {
    path: '/view_dashboard_health_exames',
    name: 'view_dashboard_health_exames',
    component: () => import('./dashboards/ExamesDashboardPage.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Exams'),
      requiresAuth: true,
      icon: 'biotech',
      requiredRole: 'view_dashboard_health_exames',
    },
  },
  {
    path: '/view_dashboard_health_historico_clinico',
    name: 'view_dashboard_health_historico_clinico',
    component: () => import('./dashboards/HistoricoClinicoDashboardPage.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Clinical History'),
      requiresAuth: true,
      icon: 'history_edu',
      requiredRole: 'view_dashboard_health_historico_clinico',
    },
  },
  ...pacienteRoutes,
  ...myHealthRoutes,
  ...consultaRoutes,
  ...receitamedicaRoutes,
  ...atestadomedicoRoutes,
  ...relatoriomedicoRoutes,
  ...clinicalsummaryRoutes,
  ...guiatransferenciaRoutes,
  ...pedidoexamemedicoRoutes,
  ...itempedidoexamemedicoRoutes,
  ...resultadopedidoexamemedicoRoutes,
  ...dadovitalRoutes,
  ...examemedicoRoutes,
  ...examparameterRoutes,
  ...classeexamemedicoRoutes,
  ...tipoexamemedicoRoutes,
  ...medicamentoRoutes,
  ...medicacaocorrenteRoutes,
  ...doencacorrenteRoutes,
  ...alergiacorrenteRoutes,
  ...horariomedicoRoutes,
  ...medicoRoutes,
  ...billingRoutes,
  ...receptionqueueRoutes,
]
