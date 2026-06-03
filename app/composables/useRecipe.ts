import { useQuery, useMutation, useQueryClient } from '@tanstack/vue-query'
import { computed, toValue } from 'vue'
import type { MaybeRef } from 'vue'
import { getProductRecipe, saveProductRecipe } from '~/api/sdk.gen'
import type { RecipeItem, RecipeRow } from '~/types'

export const useRecipe = () => {
  const queryClient = useQueryClient()

  const useFindRecipeByProduct = (productId: MaybeRef<number | null | undefined>) => {
    return useQuery({
      queryKey: computed(() => ['recipe', toValue(productId)]),
      enabled: computed(() => !!toValue(productId)),
      staleTime: 30_000,
      queryFn: async (): Promise<RecipeItem[]> => {
        const id = toValue(productId)
        if (!id) return []
        const res = await getProductRecipe({ path: { productId: id } })
        const data: any[] = (res as any).data ?? []
        return data.map((item: any) => ({
          id: item.id,
          ingredientId: item.ingredientId,
          ingredientName: item.ingredientName,
          unitary: item.unitary,
          quantity: item.quantity
        }))
      }
    })
  }

  const useSaveRecipe = () => {
    return useMutation({
      mutationFn: async ({ productId, rows }: { productId: number; rows: RecipeRow[] }) => {
        const body = rows
          .filter(r => r.ingredientId !== null && r.quantity !== null && r.quantity > 0)
          .map(r => ({ ingredientId: r.ingredientId!, quantity: r.quantity! }))
        const res = await saveProductRecipe({ path: { productId }, body })
        if ((res as any).error) throw (res as any).error
        return (res as any).data ?? []
      },
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: ['recipe', variables.productId] })
      }
    })
  }

  return { useFindRecipeByProduct, useSaveRecipe }
}
