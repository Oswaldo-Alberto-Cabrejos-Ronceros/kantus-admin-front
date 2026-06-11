export type Period = 'daily' | 'weekly' | 'monthly'

export interface Range {
  start: Date
  end: Date
}

// ===== CARTA (MENU) =====

export interface Category {
  id: number
  name: string
  description?: string
  status: boolean
}

export interface Product {
  id: number
  categoryId: number
  imageUrl?: string // No es parte del ProductRequest del backend, se gestiona aparte
  name: string
  description: string
  price: number
  status: boolean
  promotion?: Promotion
  /** false cuando algún ingrediente está bajo el stock mínimo — las cartas lo ocultan */
  available?: boolean
}

export interface Promotion {
  id: number
  productId: number
  tipo: 'porcentaje' | 'precio'
  valor: number
  fechaInicio: string | Date
  fechaFin: string | Date
  status: boolean
}

// ===== ORDERS =====

// Backend devuelve status en MAYÚSCULAS
export type OrderStatus = 'PENDIENTE' | 'PREPARANDO' | 'LISTO' | 'CAMINO' | 'ENTREGADO' | 'CANCELADO'
// Alias legibles para la UI
export type OrderStatusDisplay = 'Pendiente' | 'Preparando' | 'Listo' | 'Camino' | 'Entregado' | 'Cancelado'

// Backend devuelve type en MAYÚSCULAS
export type OrderType = 'SALON' | 'DELIVERY'

export interface OrderProduct {
  id: number
  name: string
  priceUnitary: number
  quantity: number
}

export interface Order {
  id: number
  code: string
  status: OrderStatus
  type: OrderType
  products: OrderProduct[]
  time: string | number | Date
  totalPrice: number
  location?: string
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  customerDni?: string
  tableId?: number
  tableName?: string
  paymentMethod?: string
  tip?: number
}

export type OrderDeliveryStatus = 'Pendiente' | 'Camino' | 'Entregado'

export interface OrderDelivery {
  id: number
  code?: string
  status: OrderDeliveryStatus
  customerName: string
  customerPhone?: string
  customerEmail?: string
  customerDni?: string
  address: string
  totalPrice: number
  products?: OrderProduct[]
  time?: string | number | Date
  paymentMethod?: string
}

// ===== INVENTORY =====

export interface CategoryInventory {
  id: number
  name: string
  description?: string
  status?: boolean
}

export interface ProductInventory {
  id: number
  name: string
  description?: string
  categoryId: number
  categoryName?: string
  unitary: string
  status?: boolean
  cantidad: number
  stockMinimo: number
  stockBajo?: boolean
  fechaVencimiento?: string | Date
  supplierId?: number
  supplierName?: string
}

export type MovementType = 'ENTRADA' | 'SALIDA' | 'MERMA' | 'SALIDA_VENTA'

// ===== RECETA =====

export interface RecipeItem {
  id?: number
  ingredientId: number
  ingredientName: string
  unitary: string
  quantity: number
}

export interface RecipeRow {
  ingredientId: number | null
  quantity: number | null
}

export interface MovementInventory {
  id: number
  fecha: string | Date
  productInventoryId: number // Backend usa "productInventoryId" (no "productId")
  productName: string
  tipo: MovementType
  cantidad: number
  razon: string
  fechaVencimiento?: string
}

export interface Supplier {
  id: number
  nombre: string
  ruc: string
  contacto: string
  email: string
  telefono: string
  estado: boolean
}

// ===== SALES & REVENUE =====

export interface ProductTop {
  id?: number
  productName: string
  quantity: number
  totalCollected: number
}

// Backend usa valores en MAYÚSCULAS
export type SaleMethod = 'EFECTIVO' | 'TARJETA' | 'YAPE' | 'MERCADO_PAGO'

export interface Sale {
  id: number | string
  fecha: string | Date
  codigo: string
  metodo: SaleMethod
  monto: number
  orderId?: number
  orderCode?: string
  /** ID del comprobante emitido para esta venta (null si no se solicitó) */
  comprobanteId?: number
}

// ===== EMPLOYEES =====

export type DocumentType = 'DNI' | 'CE'
export type EmployeePosition = 'Administrative' | 'Chef' | 'Waiter' | 'Cashier' | 'Delivery'
export type ContractType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT'

export interface Employee {
  id: number | string
  name: string
  lastname: string
  documentType: DocumentType
  documentNumber: string
  position: EmployeePosition
  contractType: ContractType
  weeklyHours: number // Backend: weeklyHours (no hoursWeek)
  hourlyWage: number
  status: boolean
  // System user fields
  userRole?: UserRole
  hasSystemUser?: boolean
  email?: string
}

// ===== CASHBOX =====

// Backend usa MAYÚSCULAS
export type CashBoxStatus = 'ABIERTA' | 'CERRADA'

export interface CashBox {
  id: number | string
  name: string
  openingAmount: number
  /** Saldo en efectivo físico (apertura + ventas EFECTIVO - vueltos) */
  currentBalance: number
  /** Total de ventas (todos los métodos de pago) */
  collectedSales: number
  closingAmount?: number
  /** Acumulado de pagos digitales (Yape, Tarjeta, etc.) — informativo */
  digitalBalance?: number
  openingTime: string | Date
  closingTime?: string | Date
  status: CashBoxStatus
  employeeId?: number
  employeeName?: string
}

// Backend enum: BOLETA | FACTURA
export type ComprobanteType = 'BOLETA' | 'FACTURA'

export interface Comprobante {
  id: number
  tipo: ComprobanteType
  clienteNombre: string
  clienteDocumento: string
  orderCode: string
  saleCode: string
  total: number
  itemsJson: string
  metodoPago: string
  cobradoPor: string
  fechaEmision: string | Date
  viewUrl: string
}
// Backend usa MAYÚSCULAS
export type MovementCashboxType = 'INGRESO' | 'EGRESO'

export interface MovementCashbox {
  id: number | string
  cashBoxId: number // Backend requiere cashBoxId
  dia: string | Date
  hora: string
  codigoPedidos?: string
  tipoComprobante?: string
  /** Método de pago de la venta (EFECTIVO, YAPE, TARJETA, MERCADO_PAGO). Null en movimientos manuales. */
  metodoPago?: string
  descripcion: string // Backend: requerido (no opcional)
  tipo: MovementCashboxType
  monto: number
}

export interface OrderDetailProduct {
  id: number | string
  name: string
  price: number
  quantity: number
}

// ===== TABLES =====

export interface Table {
  id: number
  name: string
  capacity?: number // Backend requiere capacity en request
  occupied: boolean
  status?: boolean
  order?: Order
  qrUrl?: string
}

// ===== AUTH =====

// Backend usa MAYÚSCULAS internamente, pero el login devuelve el role mapeado
export type UserRole = 'Admin' | 'Mozo' | 'Cajero' | 'Cocinero' | 'Delivery' | 'Cliente'
// Roles internos del backend (para CreateUserDto)
export type BackendUserRole = 'ADMIN' | 'MOZO' | 'CAJERO' | 'COCINERO' | 'DELIVERY'

export interface AuthRequest {
  email: string
  password: string
}

export interface AuthResponse {
  id: number | string
  name: string
  lastname: string
  role: BackendUserRole
  token?: string
}

// ===== DELIVERY CLIENT ORDER =====

export interface DeliveryOrderRequest {
  nombre: string
  celular: string
  email: string
  dni: string
  direccion: string
  productos: Array<{ productId: number, quantity: number }>
  metodoPago?: string
}

// ===== CHARTS =====

export interface ChartDataPoint {
  date: string
  value: number
  label?: string
}

export interface SalesComparison {
  period: string
  efectivo: number
  digital: number
  total: number
}

// ===== WHATSAPP CHAT =====

export type ConversationMode = 'BOT' | 'MANUAL' | 'CLOSED'
export type MessageDirection = 'INBOUND' | 'OUTBOUND'
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'

export interface WhatsAppConversation {
  id: number
  phoneNumber: string
  customerName: string
  orderId?: number
  mode: ConversationMode
  unreadCount: number
  lastMessageAt: string
  lastMessagePreview?: string
}

export interface WhatsAppMessage {
  id: number
  conversationId: number
  direction: MessageDirection
  content: string
  sentByUserId?: number
  sentByName?: string
  metaMessageId?: string
  status: MessageStatus
  sentAt: string
}

// ===== SERVICE REQUESTS =====

export type ServiceRequestType = 'RECIPE_CHANGE' | 'RESTOCK_REQUEST' | 'SPECIAL_DISCOUNT' | 'PRICE_ADJUSTMENT'
export type ServiceRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface ServiceRequest {
  id: number
  type: ServiceRequestType
  status: ServiceRequestStatus
  requestedById: number
  requestedByName: string
  entityId?: number
  entityName?: string
  /** JSON string con el payload propuesto */
  payload?: string
  justification: string
  adminComment?: string
  requestedAt: string | Date
  reviewedAt?: string | Date
  reviewedById?: number
  reviewedByName?: string
}

/** Items del payload de RECIPE_CHANGE (ya parseados) */
export interface RecipeChangePayloadItem {
  ingredientId: number
  quantity: number
}

export interface InventoryStockLevel {
  categoryName: string
  totalStock: number
  lowStockCount: number
}

export interface InventoryReportMovementSummary {
  productId: number
  productName: string
  totalEntradas: number
  totalSalidas: number
}

export interface InventoryReportCategorySummary {
  categoryName: string
  totalEntradas: number
  totalSalidas: number
  totalMermas: number
  cantidadEntradas: number
  cantidadMermas: number
}

export interface InventoryReportSupplierSummary {
  supplierName: string
  totalEntradas: number
  cantidadEntradas: number
}

export interface InventoryReport {
  startDate: string
  endDate: string
  period: string
  totalProducts: number
  totalEntradas: number
  totalSalidas: number
  cantidadEntradas: number
  cantidadSalidas: number
  totalMermas: number
  cantidadMermas: number
  lowStockCount: number
  expiringCount: number
  expiredCount: number
  topMovements: InventoryReportMovementSummary[]
  byCategory: InventoryReportCategorySummary[]
  bySupplier: InventoryReportSupplierSummary[]
}
