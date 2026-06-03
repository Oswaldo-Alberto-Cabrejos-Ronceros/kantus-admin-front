import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { MaybeRef } from 'vue'
import { computed, toValue } from 'vue'
import {
  getAllCategoriesInventory,
  createCategoryInventory,
  updateCategoryInventory,
  activateCategoryInventory,
  deactivateCategoryInventory,
  getCategoryInventoryById,
  getAllProductsInventory,
  createProductInventory,
  updateProductInventory,
  activateProductInventory,
  deactivateProductInventory,
  getProductInventoryById,
  getMovements,
  addMovement,
  getMovementById
} from '~/api/sdk.gen'
import { client } from '~/api/client.gen'
import type { CategoryInventoryResponse, ProductInventoryResponse, MovementInventoryResponse } from '~/api/types.gen'
import {
  mapCategoryInventoryResponseToUI,
  mapCategoryInventoryRequestFromUI,
  mapProductInventoryResponseToUI,
  mapProductInventoryRequestFromUI,
  mapMovementInventoryResponseToUI,
  mapMovementInventoryRequestFromUI
} from '~/adapters/inventory'
import type { CategoryInventory, ProductInventory, MovementInventory, InventoryReport } from '~/types'

export const useInventory = () => {
  const queryClient = useQueryClient()

  // --- Category Inventory ---
  const useFindAllCategoriesInventory = () => useQuery({
    queryKey: ['categories-inventory'],
    queryFn: async (): Promise<CategoryInventory[]> => {
      const res = await getAllCategoriesInventory()
      const data = res.data || []
      return Array.isArray(data)
        ? data.map((item) => mapCategoryInventoryResponseToUI(item as CategoryInventoryResponse))
        : (data as any)?.content?.map((item: any) => mapCategoryInventoryResponseToUI(item as CategoryInventoryResponse)) || []
    }
  })

  const useFindOneCategoryInventory = (id: MaybeRef<number>) => useQuery({
    queryKey: ['categories-inventory', id],
    queryFn: async () => {
      const res = await getCategoryInventoryById({ path: { id: toValue(id) } })
      if (res.error) throw res.error
      return res.data ? mapCategoryInventoryResponseToUI(res.data as CategoryInventoryResponse) : null
    },
    enabled: computed(() => !!toValue(id))
  })

  const useCreateCategoryInventory = () => useMutation({
    mutationFn: async (category: Partial<CategoryInventory>) => {
      const body = mapCategoryInventoryRequestFromUI(category)
      const res = await createCategoryInventory({ body })
      if (res.error) throw res.error
      return res.data ? mapCategoryInventoryResponseToUI(res.data as CategoryInventoryResponse) : null
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories-inventory'] })
  })

  const useUpdateCategoryInventory = () => useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<CategoryInventory> }) => {
      const body = mapCategoryInventoryRequestFromUI(data)
      const res = await updateCategoryInventory({ path: { id }, body })
      if (res.error) throw res.error
      return res.data ? mapCategoryInventoryResponseToUI(res.data as CategoryInventoryResponse) : null
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['categories-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['categories-inventory', variables.id] })
    }
  })

  const useActivateCategoryInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await activateCategoryInventory({ path: { id } })
      if (res.error) throw res.error
      return res.data ? mapCategoryInventoryResponseToUI(res.data as CategoryInventoryResponse) : null
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['categories-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['categories-inventory', id] })
    }
  })

  const useDeactivateCategoryInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await deactivateCategoryInventory({ path: { id } })
      if (res.error) throw res.error
      return res.data ? mapCategoryInventoryResponseToUI(res.data as CategoryInventoryResponse) : null
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['categories-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['categories-inventory', id] })
    }
  })

  // --- Product Inventory ---
  const useFindAllProductsInventory = () => useQuery({
    queryKey: ['products-inventory'],
    queryFn: async (): Promise<ProductInventory[]> => {
      const res = await getAllProductsInventory()
      const data = res.data || []
      return Array.isArray(data)
        ? data.map((item) => mapProductInventoryResponseToUI(item as ProductInventoryResponse))
        : (data as any)?.content?.map((item: any) => mapProductInventoryResponseToUI(item as ProductInventoryResponse)) || []
    }
  })

  const useFindOneProductInventory = (id: MaybeRef<number>) => useQuery({
    queryKey: ['products-inventory', id],
    queryFn: async () => {
      const res = await getProductInventoryById({ path: { id: toValue(id) } })
      if (res.error) throw res.error
      return res.data ? mapProductInventoryResponseToUI(res.data as ProductInventoryResponse) : null
    },
    enabled: computed(() => !!toValue(id))
  })

  const useCreateProductInventory = () => useMutation({
    mutationFn: async (product: Partial<ProductInventory>) => {
      const body = mapProductInventoryRequestFromUI(product)
      const res = await createProductInventory({ body })
      if (res.error) throw res.error
      return res.data ? mapProductInventoryResponseToUI(res.data as ProductInventoryResponse) : null
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
  })

  const useUpdateProductInventory = () => useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ProductInventory> }) => {
      const body = mapProductInventoryRequestFromUI(data)
      const res = await updateProductInventory({ path: { id }, body })
      if (res.error) throw res.error
      return res.data ? mapProductInventoryResponseToUI(res.data as ProductInventoryResponse) : null
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products-inventory', variables.id] })
    }
  })

  const useActivateProductInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await activateProductInventory({ path: { id } })
      if (res.error) throw res.error
      return res.data ? mapProductInventoryResponseToUI(res.data as ProductInventoryResponse) : null
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products-inventory', id] })
    }
  })

  const useDeactivateProductInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await deactivateProductInventory({ path: { id } })
      if (res.error) throw res.error
      return res.data ? mapProductInventoryResponseToUI(res.data as ProductInventoryResponse) : null
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products-inventory', id] })
    }
  })

  // --- Movements Inventory ---
  const useFindAllMovementsInventory = () => useQuery({
    queryKey: ['movements-inventory'],
    queryFn: async (): Promise<MovementInventory[]> => {
      const res = await getMovements()
      const data = res.data || []
      return Array.isArray(data)
        ? data.map((item) => mapMovementInventoryResponseToUI(item as MovementInventoryResponse))
        : (data as any)?.content?.map((item: any) => mapMovementInventoryResponseToUI(item as MovementInventoryResponse)) || []
    }
  })

  const useFindOneMovementInventory = (id: MaybeRef<number>) => useQuery({
    queryKey: ['movements-inventory', id],
    queryFn: async () => {
      const res = await getMovementById({ path: { id: toValue(id) } })
      if (res.error) throw res.error
      return res.data ? mapMovementInventoryResponseToUI(res.data as MovementInventoryResponse) : null
    },
    enabled: computed(() => !!toValue(id))
  })

  const useAddMovement = () => useMutation({
    mutationFn: async (movement: Partial<MovementInventory>) => {
      const body = mapMovementInventoryRequestFromUI(movement)
      const res = await addMovement({ body })
      if (res.error) throw res.error
      return res.data ? mapMovementInventoryResponseToUI(res.data as MovementInventoryResponse) : null
    },
    onSuccess: (_, variables) => {
      // Actualización optimista: si es ENTRADA con nueva fecha, aplicar de inmediato en cache
      if (variables.tipo === 'ENTRADA' && variables.fechaVencimiento) {
        queryClient.setQueryData(
          ['products-inventory'],
          (old: ProductInventory[] | undefined) => {
            if (!old) return old
            return old.map(p =>
              p.id === variables.productInventoryId
                ? { ...p, fechaVencimiento: variables.fechaVencimiento }
                : p
            )
          }
        )
      }
      // Siempre re-fetch para que stockBajo, cantidad y alertas queden en sync
      queryClient.invalidateQueries({ queryKey: ['movements-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-alerts'] })
      queryClient.invalidateQueries({ queryKey: ['inventory-report'] })
    }
  })

  const useDeleteProductInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await client.delete({ url: `/api/products-inventory/${id}` })
      if ((res as any).error) throw (res as any).error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
    }
  })

  const useDeleteCategoryInventory = () => useMutation({
    mutationFn: async (id: number) => {
      const res = await client.delete({ url: `/api/categories-inventory/${id}` })
      if ((res as any).error) throw (res as any).error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories-inventory'] })
      queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
    }
  })

  // --- Alertas (endpoints nuevos, llamada directa al client) ---
  const useLowStockAlerts = () => useQuery({
    queryKey: ['inventory-alerts', 'low-stock'],
    queryFn: async (): Promise<ProductInventory[]> => {
      const res = await client.get({ url: '/api/products-inventory/alerts/low-stock' })
      const data = (res as any).data || []
      return Array.isArray(data) ? data.map(mapProductInventoryResponseToUI) : []
    }
  })

  const useExpiringAlerts = (days: MaybeRef<number> = 7) => useQuery({
    queryKey: ['inventory-alerts', 'expiring', days],
    queryFn: async (): Promise<ProductInventory[]> => {
      const res = await client.get({ url: `/api/products-inventory/alerts/expiring?days=${toValue(days)}` })
      const data = (res as any).data || []
      return Array.isArray(data) ? data.map(mapProductInventoryResponseToUI) : []
    }
  })

  const useExpiredAlerts = () => useQuery({
    queryKey: ['inventory-alerts', 'expired'],
    queryFn: async (): Promise<ProductInventory[]> => {
      const res = await client.get({ url: '/api/products-inventory/alerts/expired' })
      const data = (res as any).data || []
      return Array.isArray(data) ? data.map(mapProductInventoryResponseToUI) : []
    }
  })

  // --- Reportes ---
  const useInventoryReport = (period: MaybeRef<string>) => useQuery({
    queryKey: ['inventory-report', period],
    queryFn: async (): Promise<InventoryReport> => {
      const res = await client.get({ url: `/api/inventory-movements/report?period=${toValue(period)}` })
      return (res as any).data as InventoryReport
    }
  })

  return {
    useFindAllCategoriesInventory,
    useFindOneCategoryInventory,
    useCreateCategoryInventory,
    useUpdateCategoryInventory,
    useActivateCategoryInventory,
    useDeactivateCategoryInventory,

    useFindAllProductsInventory,
    useFindOneProductInventory,
    useCreateProductInventory,
    useUpdateProductInventory,
    useActivateProductInventory,
    useDeactivateProductInventory,

    useFindAllMovementsInventory,
    useFindOneMovementInventory,
    useAddMovement,
    useDeleteProductInventory,
    useDeleteCategoryInventory,

    useLowStockAlerts,
    useExpiringAlerts,
    useExpiredAlerts,
    useInventoryReport
  }
}
