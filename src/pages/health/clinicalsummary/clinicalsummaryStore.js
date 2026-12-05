import { createBaseStore } from 'quasar_resaas'

// the view is registered as "clinicalsummaries" (not the "{model}s" convention)
export const useClinicalsummaryStore = createBaseStore(
  'clinicalsummary',
  { app: 'health', model: 'Clinicalsummary', url: 'health/clinicalsummaries' },
  {
    getters: {
      actual: (state) => state.row,
    },
  }
)
