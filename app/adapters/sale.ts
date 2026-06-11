import type { SaleResponse, SaleRequest } from '~/api/types.gen'
import type { Sale, SaleMethod } from '~/types'

export const mapSaleResponseToUI = (data: SaleResponse): Sale => ({
  id: data.id || 0,
  fecha: data.fecha || new Date(),
  codigo: data.codigo || '',
  metodo: (data.metodo || 'EFECTIVO') as SaleMethod,
  monto: data.monto || 0,
  orderId: data.orderId,
  orderCode: (data as { orderCode?: string }).orderCode ?? undefined,
  comprobanteId: (data as { comprobanteId?: number }).comprobanteId ?? undefined
})

export const mapSaleRequestFromUI = (
  data: Partial<Sale>,
  orderId: number,
  cashBoxId?: number,
  amountReceived?: number,
  comprobante?: { tipo: string, clienteNombre?: string, clienteDocumento?: string },
  orderIds?: number[]
): SaleRequest => ({
  orderId: orderId,
  // Cuenta de mesa: varias comandas cobradas juntas en una sola venta/boleta
  ...(orderIds && orderIds.length > 1 ? { orderIds } : {}),
  // cashBoxId es opcional: si es undefined el backend busca la caja activa automáticamente
  ...(cashBoxId != null ? { cashBoxId } : {}),
  metodo: (data.metodo || 'EFECTIVO') as 'EFECTIVO' | 'TARJETA' | 'YAPE' | 'MERCADO_PAGO',
  // Solo se envía cuando el pago es en efectivo
  ...(amountReceived != null ? { amountReceived } : {}),
  // Comprobante opcional — backend ignora si es null/undefined
  ...(comprobante ? { comprobante } : {})
} as SaleRequest)
