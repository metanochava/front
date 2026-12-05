
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useAlergiacorrenteStore = createBaseStore(
  'alergiacorrente',
  { app: 'health', model: 'Alergiacorrente' },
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
