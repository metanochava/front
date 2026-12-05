import { labelOf as label } from 'src/components/record/viewRoutes'

// The record pages (view_<model>, components/record/RecordViewPage) of the catalog models
// that have no view page of their own: the header and the tabs after "Details" - the related
// models' records that point at the record (model + its field, fk). A custom view_ page keeps
// its own route, so its model is not listed here. A tab shows only with list_<model>.

export const catalogViews = {
  PriceListItem: {
    label: 'Price list item',
    icon: 'price_change',
    title: (r) => label(r.price_list),
    statusField: null
  },
  PriceList: {
    label: 'Price list',
    icon: 'sell',
    title: (r) => label(r.name),
    subtitle: (r) => label(r.code),
    statusField: null,
    tabs: [
      { name: 'pricelistitem', label: 'Price list items', icon: 'price_change', model: 'PriceListItem', fk: 'price_list' }
    ]
  },
  Product: {
    label: 'Product',
    icon: 'inventory_2',
    title: (r) => label(r.nome),
    subtitle: (r) => label(r.codigo),
    statusField: null,
    tabs: [
      { name: 'pricelistitem', label: 'Price list items', icon: 'price_change', model: 'PriceListItem', fk: 'product' },
      { name: 'productmedia', label: 'Product media', icon: 'list', model: 'ProductMedia', fk: 'product' },
      { name: 'batch', label: 'Batches', icon: 'qr_code_2', model: 'Batch', fk: 'product', app: 'inventory' },
      { name: 'inventorycountline', label: 'Inventory count lines', icon: 'list', model: 'InventoryCountLine', fk: 'product', app: 'inventory' },
      { name: 'stockreservation', label: 'Stock reservations', icon: 'lock', model: 'StockReservation', fk: 'product', app: 'inventory' },
      { name: 'stockitem', label: 'Stock items', icon: 'inventory', model: 'StockItem', fk: 'product', app: 'inventory' },
      { name: 'stockmovement', label: 'Stock movements', icon: 'receipt_long', model: 'StockMovement', fk: 'product', app: 'inventory' }
    ]
  },
  ProductCategory: {
    label: 'Product category',
    icon: 'category',
    title: (r) => label(r.nome),
    statusField: null,
    tabs: [
      { name: 'product', label: 'Products', icon: 'inventory_2', model: 'Product', fk: 'categoria' }
    ]
  },
  ProductMedia: {
    label: 'Product media',
    icon: 'description',
    title: (r) => label(r.product),
    statusField: null
  }
}
