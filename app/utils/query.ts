/** Forma de una respuesta paginada `Page<T>` del backend Spring */
export interface SpringPage<T> {
  content?: T[]
  totalElements?: number
  totalPages?: number
  number?: number
  size?: number
}

/**
 * Extrae una lista de items de una respuesta que puede ser un array plano
 * o una respuesta paginada del backend Spring (con campo `content`).
 *
 * Elimina la necesidad de escribir `(data as any)?.content?.map(...)` en cada composable.
 */
export function extractItems<T>(data: unknown): T[] {
  if (!data) return []
  if (Array.isArray(data)) return data as T[]
  return (data as SpringPage<T>).content ?? []
}

/** Constantes de staleTime reutilizables */
export const STALE = {
  /** Datos que cambian en segundos: mesas, pedidos, cajas activas */
  LIVE: 30 * 1000,
  /** Datos que cambian en minutos: ventas, movimientos */
  MEDIUM: 2 * 60 * 1000,
  /** Datos casi estáticos: productos, categorías, empleados, proveedores */
  STATIC: 10 * 60 * 1000
} as const
