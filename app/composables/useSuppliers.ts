import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { MaybeRef } from 'vue'
import { computed, toValue } from 'vue'
import {
  getAllSuppliers,
  createSupplier,
  updateSupplier,
  activateSupplier,
  deactivateSupplier,
  getSupplierById
} from '~/api/sdk.gen'
import { client } from '~/api/client.gen'
import type { SupplierResponse } from '~/api/types.gen'
import { mapSupplierResponseToUI, mapSupplierRequestFromUI } from '~/adapters/supplier'
import { extractItems, STALE } from '~/utils/query'
import type { Supplier } from '~/types'

export const useSuppliers = () => {
  const queryClient = useQueryClient()

  const useFindAllSuppliers = () => {
    return useQuery({
      queryKey: ['suppliers'],
      staleTime: STALE.STATIC,
      queryFn: async (): Promise<Supplier[]> => {
        const res = await getAllSuppliers()
        return extractItems<SupplierResponse>(res.data as any).map(mapSupplierResponseToUI)
      }
    })
  }

  const useFindOneSupplier = (id: MaybeRef<number>) => {
    return useQuery({
      queryKey: ['suppliers', id],
      staleTime: STALE.STATIC,
      queryFn: async () => {
        const res = await getSupplierById({ path: { id: toValue(id) } })
        if (res.error) throw res.error
        return res.data ? mapSupplierResponseToUI(res.data as SupplierResponse) : null
      },
      enabled: computed(() => !!toValue(id))
    })
  }

  const useCreateSupplier = () => {
    return useMutation({
      mutationFn: async (supplier: Partial<Supplier>) => {
        const body = mapSupplierRequestFromUI(supplier)
        const res = await createSupplier({ body })
        if (res.error) throw res.error
        return res.data ? mapSupplierResponseToUI(res.data as SupplierResponse) : null
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['suppliers'], exact: true })
      }
    })
  }

  const useUpdateSupplier = () => {
    return useMutation({
      mutationFn: async ({ id, data }: { id: number; data: Partial<Supplier> }) => {
        const body = mapSupplierRequestFromUI(data)
        const res = await updateSupplier({ path: { id }, body })
        if (res.error) throw res.error
        return res.data ? mapSupplierResponseToUI(res.data as SupplierResponse) : null
      },
      onSuccess: (updated, variables) => {
        if (updated) queryClient.setQueryData(['suppliers', variables.id], updated)
        queryClient.invalidateQueries({ queryKey: ['suppliers'], exact: true })
      }
    })
  }

  const useActivateSupplier = () => {
    return useMutation({
      mutationFn: async (id: number) => {
        const res = await activateSupplier({ path: { id } })
        if (res.error) throw res.error
        return res.data ? mapSupplierResponseToUI(res.data as SupplierResponse) : null
      },
      onSuccess: (updated, id) => {
        if (updated) queryClient.setQueryData(['suppliers', id], updated)
        queryClient.invalidateQueries({ queryKey: ['suppliers'], exact: true })
      }
    })
  }

  const useDeactivateSupplier = () => {
    return useMutation({
      mutationFn: async (id: number) => {
        const res = await deactivateSupplier({ path: { id } })
        if (res.error) throw res.error
        return res.data ? mapSupplierResponseToUI(res.data as SupplierResponse) : null
      },
      onSuccess: (updated, id) => {
        if (updated) queryClient.setQueryData(['suppliers', id], updated)
        queryClient.invalidateQueries({ queryKey: ['suppliers'], exact: true })
      }
    })
  }

  const useDeleteSupplier = () => {
    return useMutation({
      mutationFn: async (id: number) => {
        const res = await client.delete({ url: `/api/suppliers/${id}` })
        if ((res as any).error) throw (res as any).error
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['suppliers'], exact: true })
        queryClient.invalidateQueries({ queryKey: ['products-inventory'] })
      }
    })
  }

  return {
    useFindAllSuppliers,
    useFindOneSupplier,
    useCreateSupplier,
    useUpdateSupplier,
    useActivateSupplier,
    useDeactivateSupplier,
    useDeleteSupplier
  }
}
