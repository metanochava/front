
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useMedicoStore = createBaseStore(
  'medico',
  { app: 'health', model: 'Medico' },
  {
    state: () => ({

    }),

    getters: {
      actual: (state) => state.row,
    },

    actions: {

    },

    hooks: {
      beforeLoad() {

      },

      afterLoad(data) {
        data
      },

      beforeCreate(form) {
        form
      }
    }
  }
)
