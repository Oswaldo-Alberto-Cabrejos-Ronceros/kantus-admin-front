import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { MaybeRef } from 'vue'
import { computed, toValue } from 'vue'
import {
  getSales,
  getSaleById,
  createSale,
  getLatestSales
} from '~/api/sdk.gen'
import type { SaleResponse } from '~/api/types.gen'
import { mapSaleResponseToUI, mapSaleRequestFromUI } from '~/adapters/sale'
import { extractItems, STALE } from '~/utils/query'
import type { Sale } from '~/types'

export interface SaleFilters {
  metodo?: string
  codigo?: string
  startDate?: string
  endDate?: string
  page?: number
  size?: number
}

export const useSales = () => {
  const queryClient = useQueryClient()

  const useFindAllSales = () => {
    return useQuery({
      queryKey: ['sales'],
      staleTime: STALE.MEDIUM,
      queryFn: async (): Promise<Sale[]> => {
        const res = await getSales()
        return extractItems<SaleResponse>(res.data).map(mapSaleResponseToUI)
      }
    })
  }

  const useFindOneSale = (id: MaybeRef<number>) => {
    return useQuery({
      queryKey: ['sales', id],
      staleTime: STALE.MEDIUM,
      queryFn: async () => {
        const res = await getSaleById({ path: { id: toValue(id) } })
        if (res.error) throw res.error
        return res.data ? mapSaleResponseToUI(res.data as SaleResponse) : null
      },
      enabled: computed(() => !!toValue(id))
    })
  }

  const useFindLatestSales = (limit = 10) => {
    return useQuery({
      queryKey: ['sales', 'latest', limit],
      staleTime: STALE.MEDIUM,
      queryFn: async (): Promise<Sale[]> => {
        const res = await getLatestSales({ query: { limit } })
        return extractItems<SaleResponse>(res.data).map(mapSaleResponseToUI)
      }
    })
  }

  const useSearchSales = (filters: MaybeRef<SaleFilters>) => {
    return useQuery({
      queryKey: ['sales', 'search', filters],
      staleTime: STALE.LIVE,
      queryFn: async () => {
        const f = toValue(filters)
        const query: Record<string, string | number> = {
          page: f.page ?? 0,
          size: f.size ?? 20
        }
        if (f.metodo) query.metodo = f.metodo
        if (f.codigo?.trim()) query.codigo = f.codigo.trim()
        if (f.startDate) query.startDate = f.startDate
        if (f.endDate) query.endDate = f.endDate
        const res = await getSales({ query })
        const data = res.data as SpringPage<SaleResponse> | undefined
        return {
          content: extractItems<SaleResponse>(data).map(mapSaleResponseToUI),
          totalElements: data?.totalElements ?? 0,
          totalPages: data?.totalPages ?? 0,
          page: data?.number ?? 0
        }
      }
    })
  }

  const useCreateSale = () => {
    return useMutation({
      mutationFn: async ({ sale, orderId, cashBoxId, amountReceived, comprobante, orderIds }: {
        sale: Partial<Sale>
        orderId: number
        /** Opcional — si es undefined el backend busca la caja activa automáticamente */
        cashBoxId?: number
        amountReceived?: number
        comprobante?: { tipo: string, clienteNombre?: string, clienteDocumento?: string }
        /** Cuenta de mesa: todas las comandas se cobran juntas en una sola boleta */
        orderIds?: number[]
      }) => {
        const body = mapSaleRequestFromUI(sale, orderId, cashBoxId, amountReceived, comprobante, orderIds)
        const res = await createSale({ body })
        if (res.error) throw res.error
        // Devuelve la respuesta raw para que el caller pueda acceder a comprobanteId
        return res.data ?? null
      },
      onSuccess: (_, variables) => {
        // Invalida ventas (lista y últimas)
        queryClient.invalidateQueries({ queryKey: ['sales'], exact: true })
        queryClient.invalidateQueries({ queryKey: ['sales', 'latest'], exact: true })
        // La orden pasó a ENTREGADO — invalida lista de órdenes
        queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
        queryClient.invalidateQueries({ queryKey: ['orders', 'delivery'], exact: true })
        // Invalida el listado general de cajas (saldo/ventas cobradas cambiaron)
        queryClient.invalidateQueries({ queryKey: ['cashboxes'], exact: true })
        // Si se conoce la caja específica, invalida también sus movimientos
        if (variables.cashBoxId != null) {
          queryClient.invalidateQueries({ queryKey: ['cashboxes', variables.cashBoxId] })
          queryClient.invalidateQueries({ queryKey: ['cashbox', variables.cashBoxId, 'movements'] })
        }
      }
    })
  }

  return {
    useFindAllSales,
    useFindOneSale,
    useFindLatestSales,
    useSearchSales,
    useCreateSale
  }
}
