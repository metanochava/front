import { tdc } from 'quasar_resaas'

import { warehouseRoutes } from './warehouse/warehouseRoutes'
import { stockitemRoutes } from './stockitem/stockitemRoutes'
import { stockmovementRoutes } from './stockmovement/stockmovementRoutes'
import { inventorycountRoutes } from './inventorycount/inventorycountRoutes'
import { inventorysettingRoutes } from './inventorysetting/inventorysettingRoutes'
import { batchRoutes } from './batch/batchRoutes'
import { reservationRoutes } from './reservation/reservationRoutes'
import { viewRoutes } from 'src/components/record/viewRoutes'
import { inventoryViews } from './views'

export let inventoryRoutes = [
  {
    path: '/view_inventory_dashboard',
    name: 'view_inventory_dashboard',
    component: () => import('./InventoryDashboard.vue'),
    meta: {
      title: tdc('Dashboard') + ' ' + tdc('Stock'),
      requiresAuth: true,
      icon: 'dashboard',
      requiredRole: 'view_dashboard_inventory',
    },
  },
  ...warehouseRoutes,
  ...stockitemRoutes,
  ...stockmovementRoutes,
  ...inventorycountRoutes,
  ...batchRoutes,
  ...reservationRoutes,
  ...inventorysettingRoutes,
  // record pages of the models without a view page of their own (views.js)
  ...viewRoutes('inventory', inventoryViews),
]
