import { tdc } from 'quasar_resaas'

export let receptionqueueRoutes = [
  {
    path: '/list_receptionqueue',
    name: 'list_receptionqueue',
    component: () => import('./ReceptionqueueLPage.vue'),
    meta: { title: tdc('Reception queues'), requiresAuth: true, icon: 'confirmation_number', requiredRole: 'list_receptionqueue' },
  },
]
