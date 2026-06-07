import type { ProductResponse, ProductRequest } from '~/api/types.gen'
import type { Product } from '~/types'

export const mapProductResponseToUI = (data: ProductResponse): Product => {
  return {
    id: data.id || 0,
    categoryId: data.categoryId || 0,
    imageUrl: (data as { imageUrl?: string }).imageUrl ?? '',
    name: data.name || '',
    description: data.description || '',
    price: data.price || 0,
    status: data.status ?? false
  }
}

export const mapProductRequestFromUI = (data: Partial<Product>): ProductRequest => {
  // El backend acepta `imageUrl`, pero los tipos generados por openapi-ts aún no lo
  // reflejan. Regenerar con `pnpm generate:api` (backend arriba) para quitar el cast.
  return {
    name: data.name || '',
    description: data.description || '',
    price: data.price || 0,
    categoryId: data.categoryId || 0,
    imageUrl: data.imageUrl ?? ''
  } as ProductRequest
}
