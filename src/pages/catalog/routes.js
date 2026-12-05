import { viewRoutes } from 'src/components/record/viewRoutes'
import { productcategoryRoutes } from './productcategory/productcategoryRoutes'
import { productRoutes } from './product/productRoutes'
import { productmediaRoutes } from './productmedia/productmediaRoutes'
import { pricelistRoutes } from './pricelist/pricelistRoutes'
import { catalogViews } from './views'

export let catalogRoutes = [
  ...productcategoryRoutes,
  ...productRoutes,
  ...productmediaRoutes,
  ...pricelistRoutes,
  // record pages of the models without a view page of their own (views.js)
  ...viewRoutes('catalog', catalogViews),
]
