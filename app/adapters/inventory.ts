import type {
  CategoryInventoryResponse,
  CategoryInventoryRequest,
  ProductInventoryResponse,
  ProductInventoryRequest,
  MovementInventoryResponse,
  MovementInventoryRequest
} from '~/api/types.gen'
import type { CategoryInventory, ProductInventory, MovementInventory, MovementType } from '~/types'

// Category Inventory
export const mapCategoryInventoryResponseToUI = (data: CategoryInventoryResponse): CategoryInventory => ({
  id: data.id,
  name: data.name,
  description: data.description,
  status: data.status
})

export const mapCategoryInventoryRequestFromUI = (data: Partial<CategoryInventory>): CategoryInventoryRequest => ({
  name: data.name || '',
  description: data.description || undefined
})

// Product Inventory
export const mapProductInventoryResponseToUI = (data: any): ProductInventory => ({
  id: data.id || 0,
  name: data.name || '',
  description: data.description,
  categoryId: data.categoryId || 0,
  categoryName: data.categoryName || '',
  unitary: data.unitary || 'Unidad',
  status: data.status ?? false,
  cantidad: data.cantidad ?? 0,
  stockMinimo: data.stockMinimo ?? 0,
  stockBajo: data.stockBajo ?? false,
  fechaVencimiento: data.fechaVencimiento || undefined,
  supplierId: data.supplierId || undefined,
  supplierName: data.supplierName || undefined
})

export const mapProductInventoryRequestFromUI = (data: Partial<ProductInventory>): any => ({
  name: data.name || '',
  description: data.description || null,
  categoryId: data.categoryId || 0,
  unitary: data.unitary || 'Unidad',
  cantidad: data.cantidad ?? 0,
  stockMinimo: data.stockMinimo ?? 0,
  fechaVencimiento: data.fechaVencimiento || null,
  supplierId: data.supplierId || null
})

// Movement Inventory
export const mapMovementInventoryResponseToUI = (data: MovementInventoryResponse): MovementInventory => ({
  id: data.id || 0,
  fecha: data.fecha || new Date(),
  productInventoryId: data.productInventoryId || 0,
  productName: data.productInventoryName || '',
  tipo: (data.tipo || 'ENTRADA') as MovementType,
  cantidad: data.cantidad || 0,
  razon: data.razon || ''
})

export const mapMovementInventoryRequestFromUI = (data: Partial<MovementInventory>): MovementInventoryRequest & { fechaVencimiento?: string } => ({
  productInventoryId: data.productInventoryId || 0,
  tipo: (data.tipo || 'ENTRADA') as 'ENTRADA' | 'SALIDA',
  cantidad: data.cantidad || 0,
  razon: data.razon || '',
  ...(data.fechaVencimiento ? { fechaVencimiento: data.fechaVencimiento } : {})
})
