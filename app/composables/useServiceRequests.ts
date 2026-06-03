import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { client } from '~/api/client.gen'
import type { ServiceRequest, ServiceRequestType, RecipeRow } from '~/types'

const BASE = '/api/service-requests'

export const useServiceRequests = () => {
  const queryClient = useQueryClient()

  // ── Admin: todas las solicitudes ──────────────────────────────────────────────
  const useFindAllRequests = () => useQuery({
    queryKey: ['service-requests'],
    queryFn: async (): Promise<ServiceRequest[]> => {
      const res = await client.get({ url: BASE })
      return ((res as any).data ?? []) as ServiceRequest[]
    }
  })

  // ── Admin: solo pendientes ─────────────────────────────────────────────────────
  const useFindPendingRequests = () => useQuery({
    queryKey: ['service-requests', 'pending'],
    queryFn: async (): Promise<ServiceRequest[]> => {
      const res = await client.get({ url: `${BASE}/pending` })
      return ((res as any).data ?? []) as ServiceRequest[]
    }
  })

  // ── Usuario: mis solicitudes ──────────────────────────────────────────────────
  const useFindMyRequests = () => useQuery({
    queryKey: ['service-requests', 'my'],
    queryFn: async (): Promise<ServiceRequest[]> => {
      const res = await client.get({ url: `${BASE}/my` })
      return ((res as any).data ?? []) as ServiceRequest[]
    }
  })

  // ── Crear solicitud ───────────────────────────────────────────────────────────
  const useCreateRequest = () => useMutation({
    mutationFn: async (payload: {
      type: ServiceRequestType
      entityId?: number
      payload?: string
      justification: string
    }): Promise<ServiceRequest> => {
      const res = await client.post({ url: BASE, body: payload })
      if ((res as any).error) throw (res as any).error
      return (res as any).data as ServiceRequest
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-requests'] })
    }
  })

  // ── Admin: aprobar ────────────────────────────────────────────────────────────
  const useApproveRequest = () => useMutation({
    mutationFn: async ({ id, adminComment }: { id: number; adminComment?: string }): Promise<ServiceRequest> => {
      const res = await client.patch({ url: `${BASE}/${id}/approve`, body: { adminComment } })
      if ((res as any).error) throw (res as any).error
      return (res as any).data as ServiceRequest
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-requests'] })
    }
  })

  // ── Admin: rechazar ───────────────────────────────────────────────────────────
  const useRejectRequest = () => useMutation({
    mutationFn: async ({ id, adminComment }: { id: number; adminComment?: string }): Promise<ServiceRequest> => {
      const res = await client.patch({ url: `${BASE}/${id}/reject`, body: { adminComment } })
      if ((res as any).error) throw (res as any).error
      return (res as any).data as ServiceRequest
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['service-requests'] })
    }
  })

  // ── Helper: serializar payload de RECIPE_CHANGE ───────────────────────────────
  const serializeRecipePayload = (rows: RecipeRow[]): string => {
    const items = rows
      .filter(r => r.ingredientId !== null && r.quantity !== null && r.quantity > 0)
      .map(r => ({ ingredientId: r.ingredientId, quantity: r.quantity }))
    return JSON.stringify(items)
  }

  return {
    useFindAllRequests,
    useFindPendingRequests,
    useFindMyRequests,
    useCreateRequest,
    useApproveRequest,
    useRejectRequest,
    serializeRecipePayload
  }
}
