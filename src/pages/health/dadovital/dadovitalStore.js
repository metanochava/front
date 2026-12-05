
import { /* HTTPAuth, url,*/ createBaseStore } from 'quasar_resaas'

export const useDadovitalStore = createBaseStore(
  'dadovital',
  { app: 'health', model: 'Dadovital' },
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
