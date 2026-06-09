import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { MaybeRef } from 'vue'
import { computed, toValue } from 'vue'
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  getDeliveryOrders,
  cancelOrder,
  getActiveOrdersByTable
} from '~/api/sdk.gen'
import type { OrderResponse, UpdateOrderStatusData } from '~/api/types.gen'
import { mapOrderResponseToUI, mapOrderRequestFromUI } from '~/adapters/order'
import { extractItems, STALE } from '~/utils/query'
import type { Order, OrderDelivery, OrderDeliveryStatus } from '~/types'

export const useOrders = () => {
  const queryClient = useQueryClient()

  const useFindAllOrders = () => {
    return useQuery({
      queryKey: ['orders'],
      staleTime: STALE.LIVE,
      queryFn: async (): Promise<Order[]> => {
        const res = await getOrders()
        return extractItems<OrderResponse>(res.data).map(mapOrderResponseToUI)
      }
    })
  }

  const useFindOneOrder = (id: MaybeRef<number>) => {
    return useQuery({
      queryKey: ['orders', id],
      staleTime: STALE.LIVE,
      queryFn: async () => {
        const res = await getOrderById({ path: { id: toValue(id) } })
        if (res.error) throw res.error
        return res.data ? mapOrderResponseToUI(res.data as OrderResponse) : null
      },
      enabled: computed(() => !!toValue(id))
    })
  }

  const useGetDeliveryOrders = () => {
    return useQuery({
      queryKey: ['orders', 'delivery'],
      staleTime: STALE.LIVE,
      queryFn: async (): Promise<OrderDelivery[]> => {
        const res = await getDeliveryOrders()
        if (res.error) throw res.error

        const statusMapFromBackend: Record<string, OrderDeliveryStatus> = {
          PENDIENTE: 'Pendiente', CAMINO: 'Camino', ENTREGADO: 'Entregado',
          Pendiente: 'Pendiente', Camino: 'Camino', Entregado: 'Entregado'
        }

        // El backend de delivery devuelve campos extra no declarados en OrderResponse;
        // lo tratamos como OrderDelivery tras normalizar el estado.
        return extractItems<OrderResponse>(res.data).map(item => ({
          ...item,
          status: statusMapFromBackend[item.status as string] ?? item.status
        })) as unknown as OrderDelivery[]
      }
    })
  }

  const useCreateOrder = () => {
    return useMutation({
      mutationFn: async (order: Partial<Order>) => {
        const body = mapOrderRequestFromUI(order)
        const res = await createOrder({ body })
        if (res.error) throw res.error
        return res.data ? mapOrderResponseToUI(res.data as OrderResponse) : null
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
      }
    })
  }

  const useUpdateOrderStatus = () => {
    return useMutation({
      mutationFn: async ({ id, status }: { id: number, status: string }) => {
        const res = await updateOrderStatus({
          path: { id },
          query: { status: status as UpdateOrderStatusData['query']['status'] }
        })
        if (res.error) throw res.error
        return res.data ? mapOrderResponseToUI(res.data as OrderResponse) : null
      },
      onSuccess: (updatedOrder, variables) => {
        // Actualiza el item individual en caché sin refetch
        if (updatedOrder) {
          queryClient.setQueryData(['orders', variables.id], updatedOrder)
        }
        // Invalida las listas para que se sincronicen
        queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
        queryClient.invalidateQueries({ queryKey: ['orders', 'delivery'], exact: true })
      }
    })
  }

  /** Anula una comanda PENDIENTE (no afecta inventario: el stock se descuenta al cobrar) */
  const useCancelOrder = () => {
    return useMutation({
      mutationFn: async (id: number) => {
        const res = await cancelOrder({ path: { id } })
        if (res.error) throw res.error
        return res.data ? mapOrderResponseToUI(res.data as OrderResponse) : null
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['orders'] })
      }
    })
  }

  /** Pedidos abiertos (no entregados/cancelados) de una mesa — para la cuenta de mesa */
  const useFindActiveOrdersByTable = (tableId: MaybeRef<number | null | undefined>) => {
    return useQuery({
      queryKey: computed(() => ['orders', 'table', toValue(tableId)]),
      staleTime: STALE.LIVE,
      enabled: computed(() => !!toValue(tableId)),
      queryFn: async (): Promise<Order[]> => {
        const res = await getActiveOrdersByTable({ path: { tableId: toValue(tableId) as number } })
        if (res.error) throw res.error
        return ((res.data ?? []) as OrderResponse[]).map(mapOrderResponseToUI)
      }
    })
  }

  return {
    useFindAllOrders,
    useFindOneOrder,
    useFindActiveOrdersByTable,
    useGetDeliveryOrders,
    useCreateOrder,
    useUpdateOrderStatus,
    useCancelOrder
  }
}
