
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useClasseexamemedicoStore = createBaseStore(
  'classeexamemedico',
  { app: 'health', model: 'Classeexamemedico' },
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
