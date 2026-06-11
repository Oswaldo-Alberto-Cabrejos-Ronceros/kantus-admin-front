import type { ProductResponse, ProductRequest } from '~/api/types.gen'
import type { Product, Promotion } from '~/types'

export const mapProductResponseToUI = (data: ProductResponse): Product => {
  // `promotion` aún no está en la spec generada (backend pendiente) — se lee directo.
  const promotion = (data as { promotion?: Promotion }).promotion
  return {
    id: data.id || 0,
    categoryId: data.categoryId || 0,
    imageUrl: (data as { imageUrl?: string }).imageUrl ?? '',
    name: data.name || '',
    description: data.description || '',
    price: data.price || 0,
    status: data.status ?? false,
    promotion: promotion ?? undefined,
    // `available` aún no está en la spec generada — se lee directo de la respuesta
    available: (data as { available?: boolean }).available ?? true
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
