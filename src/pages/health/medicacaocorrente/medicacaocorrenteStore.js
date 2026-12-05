
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useMedicacaocorrenteStore = createBaseStore(
  'medicacaocorrente',
  { app: 'health', model: 'Medicacaocorrente' },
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
