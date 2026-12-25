// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'

const perms = new Set()
const del = vi.fn(() => Promise.resolve({ data: {} }))
const getItemPedido = vi.fn(() => Promise.resolve())
let confirm = null
const store = reactive({ row: { id: 'req1' }, requestItems: [], getItemPedido })

vi.mock('quasar_resaas', () => ({
  tdc: (t) => t,
  ds: (v) => v,
  url: ({ url }) => url,
  HTTPAuth: { get: vi.fn(() => Promise.resolve({ data: [] })), post: vi.fn(), delete: (...a) => del(...a) },
  sDialog: () => ({ onOk: (fn) => { confirm = fn } }),
  rawValue: (v) => (v && typeof v === 'object' ? v.id : v),
  useUserStore: () => ({ can: (p) => perms.has(p), data: { id: 'me' } }),
}))
vi.mock('./../pedidoexamemedico/pedidoexamemedicoStore.js', () => ({ usePedidoexamemedicoStore: () => store }))

const { default: AddResultadoModal } = await import('./AddResultadoModal.vue')

const pass = { template: '<div><slot /></div>' }
const mountModal = () => {
  return shallowMount(AddResultadoModal, {
    props: { modelValue: true },
    global: {
      renderStubDefaultSlot: true,
      stubs: {
        'q-dialog': pass, 's-modal-card': pass, 'q-card': pass, 'q-card-actions': pass, 'q-card-section': pass, 'q-bar': pass,
        's-btn': { template: '<button><slot /></button>' },
      },
    },
  })
}
const item = (resultado) => ({ id: 'i1', exame: { label: 'Hemogram' }, estado_exame: {}, resultado })

describe('AddResultadoModal - delete a result', () => {
  beforeEach(() => { perms.clear(); del.mockClear(); getItemPedido.mockClear(); confirm = null })

  it('deletes a result that is not validated, only after the confirmation', async () => {
    perms.add('delete_resultadoexamemedico')
    store.requestItems = [item({ id: 'r1', validado: false, created_by: { id: 'me' } })]
    const wrapper = mountModal()
    await wrapper.find('[data-test="result-delete"]').trigger('click')
    expect(del).not.toHaveBeenCalled()
    confirm()
    await flushPromises()
    expect(del).toHaveBeenCalledWith('health/resultadoexamemedicos/r1/')
    expect(getItemPedido).toHaveBeenCalledWith('req1')
  })

  it.each([
    ['without the permission', false, { id: 'r1', validado: false, created_by: { id: 'me' } }],
    ['for a result of another user', true, { id: 'r1', validado: false, created_by: { id: 'other' } }],
    ['for a validated result', true, { id: 'r1', validado: true, created_by: { id: 'me' } }],
    ['when there is no result yet', true, { id: null }],
  ])('is not offered %s', (_, allowed, resultado) => {
    if (allowed) perms.add('delete_resultadoexamemedico')
    store.requestItems = [item(resultado)]
    expect(mountModal().find('[data-test="result-delete"]').exists()).toBe(false)
  })
})
