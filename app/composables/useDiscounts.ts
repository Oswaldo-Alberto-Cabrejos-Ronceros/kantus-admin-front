import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { client } from '~/api/client.gen'
import type { DiscountRequest } from '~/utils/validations'

/**
 * Promociones / ofertas por producto ("precio especial temporal").
 *
 * ⚠️ BACKEND PENDIENTE: estos endpoints todavía NO existen en el backend.
 * Se llaman con `client` directo (igual que el chat) porque no están en la spec
 * generada. Contrato esperado (ver nota al final del PR):
 *   - POST   /api/promotions                 body: { productId, tipo, valor }
 *   - DELETE /api/promotions/product/{id}
 *   - además, la respuesta de producto debe traer su `promotion` activa anidada.
 */
export function useDiscounts() {
  const queryClient = useQueryClient()

  const invalidateProducts = () => {
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  /** Aplica (o reemplaza) la oferta de un producto */
  const useCreateDiscount = () => useMutation({
    mutationFn: async ({ productId, data }: { productId: number, data: DiscountRequest }) => {
      const res = await client.post({
        url: '/api/promotions',
        body: { productId, tipo: data.tipo, valor: data.cantidad }
      })
      if (res.error) throw res.error
      return res.data
    },
    onSuccess: invalidateProducts
  })

  /** Quita la oferta activa de un producto */
  const useRemoveDiscount = () => useMutation({
    mutationFn: async (productId: number) => {
      const res = await client.delete({ url: `/api/promotions/product/${productId}` })
      if (res.error) throw res.error
      return res.data
    },
    onSuccess: invalidateProducts
  })

  return { useCreateDiscount, useRemoveDiscount }
}
