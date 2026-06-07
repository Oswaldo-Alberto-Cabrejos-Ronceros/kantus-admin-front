import { useQuery } from '@tanstack/vue-query'
import { client } from '~/api/client.gen'
import type { MaybeRef } from 'vue'
import { toValue, computed } from 'vue'

export interface DashboardSummary {
  ventasHoy: number
  ventasSemana: number
  pedidosHoy: number
  efectivoEnCaja: number
  totalRecaudadoCaja: number
  cajaActiva: string | null
}

export interface ChartPoint {
  date: string // 'YYYY-MM-DD'
  total: number
}

export const useDashboard = () => {
  const useSummary = () => useQuery({
    queryKey: ['dashboard-summary'],
    refetchInterval: 1000 * 60 * 2, // refrescar cada 2 minutos
    queryFn: async (): Promise<DashboardSummary> => {
      const res = await client.get({ url: '/api/dashboard/summary' })
      const d = (res.data ?? {}) as Partial<DashboardSummary>
      return {
        ventasHoy: Number(d.ventasHoy ?? 0),
        ventasSemana: Number(d.ventasSemana ?? 0),
        pedidosHoy: Number(d.pedidosHoy ?? 0),
        efectivoEnCaja: Number(d.efectivoEnCaja ?? 0),
        totalRecaudadoCaja: Number(d.totalRecaudadoCaja ?? 0),
        cajaActiva: d.cajaActiva ?? null
      }
    }
  })

  const useChart = (startDate: MaybeRef<string>, endDate: MaybeRef<string>) => useQuery({
    queryKey: ['dashboard-chart', startDate, endDate],
    queryFn: async (): Promise<ChartPoint[]> => {
      const s = toValue(startDate)
      const e = toValue(endDate)
      if (!s || !e) return []
      const res = await client.get({ url: `/api/dashboard/chart?startDate=${s}&endDate=${e}` })
      const data = res.data
      if (!Array.isArray(data)) return []
      return (data as Array<{ date?: unknown, total?: unknown }>).map(p => ({
        date: String(p.date),
        total: Number(p.total ?? 0)
      }))
    },
    enabled: computed(() => !!toValue(startDate) && !!toValue(endDate))
  })

  return { useSummary, useChart }
}
