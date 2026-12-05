import { restRoutes, authRoutes, docsRoutes } from 'quasar_resaas'
import {  MainLayout, CrudPage } from 'quasar_resaas'
import { academicaRoutes } from './../pages/academic/routes'
import { pedagogicaRoutes } from './../pages/pedagogy/routes'
import { laboratorioRoutes } from './../pages/laboratory/routes'

import { amalSiteRoutes } from 'src/sites/amal/routes'
import { docodelaSiteRoutes } from 'src/sites/docodela/routes'
import { portfolioSiteRoutes } from 'src/sites/metano/routes'
import { mytechSiteRoutes } from 'src/sites/mytech/routes'
import { resaasSiteRoutes } from 'src/sites/resaas/routes'

import { inventoryRoutes } from './../pages/inventory/routes'
import { catalogRoutes } from './../pages/catalog/routes'
import { saudeRoutes } from './../pages/health/routes'
import { hrRoutes } from './../pages/hr/routes'
import { salesRoutes } from './../pages/sales/routes'
import { farmaciaRoutes } from './../pages/pharmacy/routes'
import { purchasesRoutes } from './../pages/purchases/routes'
import { accountingRoutes } from './../pages/accounting/routes'
import { crmRoutes } from './../pages/crm/routes'
import { workflowRoutes } from './../pages/workflow/routes'
import { hospitalityRoutes, hospitalityPublicRoutes } from './../pages/hospitality/routes'
import { missingFormRoutes } from 'src/components/record/viewRoutes'
import { farmaciaViews } from './../pages/pharmacy/views'
import { crmViews } from './../pages/crm/views'
import { salesViews } from './../pages/sales/views'
import { catalogViews } from './../pages/catalog/views'
import { inventoryViews } from './../pages/inventory/views'
import { hrViews } from './../pages/hr/views'
import { academicaViews } from './../pages/academic/views'
import { accountingViews } from './../pages/accounting/views'
import { workflowViews } from './../pages/workflow/views'
import { purchasesViews } from './../pages/purchases/views'

// add_<model> / change_<model>/:id for every model with a list and no form
// page of its own (components/record/RecordFormPage.vue; a read-only endpoint
// shows "cannot be created here" - schema.operations). Not here on purpose:
// Health (saude); the workflow pages with their own actions (sale,
// dispensa, inventorycount, journalentry, purchaseorder); the notifications'
// system records (outbox, delivery attempts); formdefinition and app, which
// have their own pages.
const FORM_SOURCES = [
  ['pharmacy', farmaciaViews], ['crm', crmViews], ['sales', salesViews],
  ['catalog', catalogViews], ['inventory', inventoryViews], ['hr', hrViews],
  ['academic', academicaViews], ['accounting', accountingViews], ['workflow', workflowViews],
  ['purchases', purchasesViews],
  // modules without a views.js, and models listed by a module's own page
  ['hospitality', ['DiningArea', 'DiningTable', 'PrepStation', 'TableRequest', 'TableOrder']],
  ['pedagogy', ['LessonPlan', 'Lesson', 'Material', 'Assignment', 'Submission', 'CalendarEvent', 'ProgressNote', 'ClassMessage']],
  ['laboratory', ['Room', 'Network', 'Workstation', 'Equipment', 'Environment', 'LabSession', 'RemoteAccessSession', 'VirtualLab']],
  ['academic', ['TimetableSlot', 'PriorSchooling']],
  ['crm', ['Opportunity']],
  ['workflow', ['WorkflowInstance']],
]

const host = window.location.hostname

// computed once: the module routes, then the add_/change_ routes they lack
const formRoutesFor = missingFormRoutes(
  [...restRoutes, ...catalogRoutes, ...inventoryRoutes, ...hrRoutes, ...saudeRoutes, ...salesRoutes, ...farmaciaRoutes,
    ...purchasesRoutes, ...accountingRoutes, ...crmRoutes, ...workflowRoutes, ...academicaRoutes,
    ...pedagogicaRoutes, ...laboratorioRoutes, ...hospitalityRoutes],
  FORM_SOURCES
)

const domainRoutes = {
  "clinicaamal.co.mz": amalSiteRoutes,
  "amal.dev.mytech.co.mz": amalSiteRoutes,
  "docodela.co.mz": docodelaSiteRoutes,
  "docodela.dev.mytech.co.mz": docodelaSiteRoutes,
  // the portfolio: add the real domain here (e.g. "metanochava.dev": portfolioSiteRoutes)

  "cv.metano.cc": portfolioSiteRoutes,
  "cv.metanochavana.link": portfolioSiteRoutes,
  "metano.metano.cc": portfolioSiteRoutes,
  "metano.metanochavana.link": portfolioSiteRoutes,
  "metano.mytech.co.mz": portfolioSiteRoutes,

  "mytech.co.mz": mytechSiteRoutes,
  "dev.mytech.co.mz": mytechSiteRoutes,
  "resaas.mytech.co.mz": resaasSiteRoutes,
  "resaas.dev.mytech.co.mz": resaasSiteRoutes,
}

// Preview a site while developing, without its domain:  http://localhost:9000/?site=portfolio
const previewSites = { portfolio: portfolioSiteRoutes, amal: amalSiteRoutes, docodela: docodelaSiteRoutes, mytech: mytechSiteRoutes, resaas: resaasSiteRoutes }
const previewSite = import.meta.env.DEV
  ? previewSites[new URLSearchParams(window.location.search).get('site')]
  : null

let routes = []

const siteRoutes = previewSite || domainRoutes[host] || []

if(siteRoutes.length !== 0 ){
  // a table's QR page works on every domain of the Entity (its own site too)
  routes = [ ...siteRoutes, ...hospitalityPublicRoutes, {path: '/:catchAll(.*)*',component: () => import('pages/ErrorNotFound.vue'), }]
}else{
  routes = [

    ...authRoutes,
    ...docsRoutes,
    // the page a table's QR code opens (public, outside the main layout)
    ...hospitalityPublicRoutes,

    {
      path: '/',
      component: MainLayout,
      children: [
        {
          // the dashboards (was '/home' / name 'home')
          path: '/dashboard',
          component: () => import('src/pages/IndexPage.vue'),
          name: 'dashboard'
        },
        {
          // the Entity's welcome (was '/authwelcome' / name 'authwelcome');
          // '/home' is now quasar_resaas' start page without an Entity
          path: 'welcome',
          component: () => import('src/pages/WelcomePage.vue'),
          name: 'welcome',
        },
        { path: 'authwelcome', redirect: { name: 'welcome' } },
        {
          path: 'crud',
          component:CrudPage,
          name: 'crud_state',
        },

        {
          path: 'crud/:module/:model/go',
          component: CrudPage,
          name: 'crud_route',
        },
        ...restRoutes,
        ...catalogRoutes,
        ...inventoryRoutes,
        ...hrRoutes,
        ...saudeRoutes,
        ...salesRoutes,
        ...farmaciaRoutes,
        ...purchasesRoutes,
        ...accountingRoutes,
        ...crmRoutes,
        ...workflowRoutes,
        ...academicaRoutes,
        ...pedagogicaRoutes,
        ...laboratorioRoutes,
        ...hospitalityRoutes
      ].concat(formRoutesFor),
    },

    {
      path: '/:catchAll(.*)*',
      component: () => import('pages/ErrorNotFound.vue'),
    },
  ]
}

export default routes
