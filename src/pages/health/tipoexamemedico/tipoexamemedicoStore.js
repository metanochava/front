
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useTipoexamemedicoStore = createBaseStore(
  'tipoexamemedico',
  { app: 'health', model: 'Tipoexamemedico', url: 'health/catalogoexames' },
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
