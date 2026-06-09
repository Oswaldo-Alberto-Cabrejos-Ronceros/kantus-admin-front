<template>
  <UDashboardPanel id="mesas">
    <template #header>
      <UDashboardNavbar title="Mesas" :ui="{ right: 'gap-3' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <div class="flex items-center gap-3">
            <template v-if="employee">
              <UBadge
                v-if="hasOpenCashbox"
                color="success"
                variant="soft"
                size="sm"
              >
                Caja Abierta: {{ activeCashbox?.name }}
              </UBadge>
              <UBadge
                v-else
                color="error"
                variant="soft"
                size="sm"
                icon="i-lucide-lock"
              >
                Sin caja abierta
              </UBadge>
            </template>
          </div>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="isLoading" class="flex justify-center items-center h-64">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
      </div>
      <div v-else class="flex flex-col gap-6 pb-4">
        <HomeStats :stats="stats" :columns="3" />

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
          <TableCard
            v-for="table in tables"
            :key="table.id"
            :table-name="table.name"
            :is-occupied="table.occupied || !!table.order"
            :order="table.order"
            class="stagger-item"
            @click="openOrderDetails(table)"
            @take-order="openTakeOrder(table)"
          />
        </div>
      </div>
    </template>
  </UDashboardPanel>

  <!-- Order Details Modal -->
  <UModal v-model:open="isModalOpen" title="Detalles de Orden">
    <template #body>
      <!-- Pantalla de éxito post-cobro -->
      <Transition name="payment-success" appear>
        <div
          v-if="paymentSuccess"
          class="flex flex-col items-center justify-center gap-5 py-10 px-4"
        >
          <div class="relative flex items-center justify-center">
            <span class="absolute inline-flex h-24 w-24 rounded-full bg-success/20 animate-ping" style="animation-duration: 1s;" />
            <div class="relative flex h-20 w-20 items-center justify-center rounded-full bg-success/15 border-2 border-success">
              <UIcon name="i-lucide-badge-check" class="w-10 h-10 text-success" />
            </div>
          </div>
          <div class="text-center">
            <p class="text-xl font-bold text-highlighted">
              ¡Cobro registrado!
            </p>
            <p class="text-sm text-muted mt-1">
              El pago fue procesado correctamente.
            </p>
          </div>
          <UButton
            v-if="lastComprobanteId"
            color="primary"
            variant="soft"
            icon="i-lucide-receipt"
            size="sm"
            :to="`${backendUrl}/api/comprobantes/${lastComprobanteId}/view`"
            target="_blank"
          >
            Ver comprobante
          </UButton>
        </div>
      </Transition>

      <!-- Formulario normal (oculto durante el éxito) -->
      <template v-if="!paymentSuccess">
        <!-- Cargando comandas -->
        <div v-if="tableOrdersLoading" class="flex justify-center py-10">
          <UIcon name="i-lucide-loader-2" class="w-7 h-7 animate-spin text-primary" />
        </div>

        <!-- Cuenta de mesa: varias comandas abiertas -->
        <div v-else-if="(tableOrders?.length ?? 0) > 1 && !selectedComanda && !payingAccount" class="flex flex-col gap-3">
          <div class="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 flex items-center justify-between">
            <div>
              <p class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">
                Cuenta de {{ selectedTable?.name }}
              </p>
              <p class="text-sm font-semibold text-highlighted">
                {{ tableOrders?.length }} comandas abiertas
              </p>
            </div>
            <span class="text-xl font-extrabold text-ember-gradient">{{ formatPrice(tableTotal) }}</span>
          </div>
          <!-- Todas las comandas se cobran juntas: una sola venta y una sola boleta -->
          <UButton
            color="primary"
            icon="i-lucide-receipt"
            block
            :disabled="!accountReady"
            @click="payingAccount = true"
          >
            Cobrar todo en una boleta ({{ formatPrice(tableTotal) }})
          </UButton>
          <p v-if="!accountReady" class="text-xs text-warning text-center">
            Aún hay comandas en preparación. Podrás cobrar cuando todas estén listas.
          </p>
          <p class="text-xs text-muted">
            Toca una comanda para ver su detalle o anularla:
          </p>
          <button
            v-for="o in tableOrders"
            :key="o.id"
            type="button"
            class="flex items-center gap-3 rounded-xl border border-default/50 bg-elevated/30 px-3 py-3 text-left transition-colors hover:border-primary/40"
            @click="selectedComanda = o"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm font-semibold text-highlighted truncate">
                {{ o.code }}
              </p>
              <p class="text-xs text-muted">
                {{ o.products?.length ?? 0 }} ítems · {{ o.status }}
              </p>
            </div>
            <span class="font-extrabold text-primary whitespace-nowrap">{{ formatPrice(orderTotal(o)) }}</span>
            <UIcon name="i-lucide-chevron-right" class="text-muted shrink-0" />
          </button>
        </div>

        <!-- Una comanda (única o elegida de la cuenta) -->
        <template v-else>
          <button
            v-if="(tableOrders?.length ?? 0) > 1"
            type="button"
            class="mb-3 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-primary"
            @click="selectedComanda = null; payingAccount = false"
          >
            <UIcon name="i-lucide-arrow-left" class="h-4 w-4" />
            Volver a la cuenta
          </button>
          <TableFormOrderDetails
            v-if="currentOrder"
            :order="currentOrder"
            :table-name="selectedTable?.name"
            :loading="isSubmitting"
            :cash-balance="activeCashbox?.currentBalance"
            :allow-payment="payingAccount || (tableOrders?.length ?? 0) <= 1"
            @submit="handleSubmit"
            @cancel="isModalOpen = false"
            @cancel-order="handleCancelOrder"
            @change-status="handleChangeStatus"
          />
          <div v-else class="empty-state py-8">
            <UIcon name="i-lucide-armchair" class="w-12 h-12 mb-3" />
            <p class="text-sm font-medium text-muted">
              Esta mesa está libre.
            </p>
          </div>
        </template>
      </template>
    </template>
  </UModal>

  <!-- Take Order Modal -->
  <UModal v-model:open="isTakeOrderOpen" title="Tomar Pedido">
    <template #body>
      <TableFormTakeOrder
        v-if="selectedTable"
        :table-id="selectedTable.id"
        :table-name="selectedTable.name"
        :products="menuProducts || []"
        :loading="isSubmitting"
        @submit="handleTakeOrder"
        @cancel="isTakeOrderOpen = false"
      />
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import type { Table, Order, OrderStatus, OrderProduct } from '~/types'
import type { ProcessOrderRequest, TakeOrderRequest } from '~/utils/validations'
import { useAuth } from '~/composables/auth'
import { useEmployees } from '~/composables/useEmployees'

definePageMeta({
  layout: 'waiter'
})

const toast = useToast()

const { useFindAllTables, useOccupyTable, useFreeTable } = useTables()
const { useFindAllProducts } = useProducts()
const { useUpdateOrderStatus, useCreateOrder, useCancelOrder, useFindAllOrders, useFindActiveOrdersByTable } = useOrders()
const { useCreateSale } = useSales()

const { data: rawTables, isPending: isLoadingTables } = useFindAllTables()
const { data: menuProducts } = useFindAllProducts()
const { data: orders, isPending: isLoadingOrders } = useFindAllOrders()

const isLoading = computed(() => isLoadingTables.value || isLoadingOrders.value)
const updateStatusMutation = useUpdateOrderStatus()
const createOrderMutation = useCreateOrder()
const cancelOrderMutation = useCancelOrder()
const createSaleMutation = useCreateSale()
const occupyTableMutation = useOccupyTable()
const freeTableMutation = useFreeTable()

// Sesión y caja activa del sistema (solo lectura, el mozo no puede abrir caja)
// El mozo usa la caja que abrió el cajero — busca la primera ABIERTA del sistema
const { user } = useAuth()
const userId = computed(() => Number(user.value?.id) || 0)

const { useFindEmployeeByUserId } = useEmployees()
const { data: employee } = useFindEmployeeByUserId(userId)

// Usa la misma cache que las páginas de cajas para no hacer requests duplicados
// y garantizar que refleja la caja abierta sin importar quién la abrió (cajero o admin)
const { useFindAllCashBoxes } = useCashBoxes()
const { data: allCashboxes } = useFindAllCashBoxes()
const activeCashbox = computed(() => allCashboxes.value?.find(b => b.status === 'ABIERTA') ?? null)
const hasOpenCashbox = computed(() => !!activeCashbox.value)

const tables = computed<Table[]>(() => {
  if (!rawTables.value) return []
  return (rawTables.value as Table[]).map((table: Table) => {
    const tableOrder = orders.value?.find(
      o => o.tableId === table.id && o.status !== 'ENTREGADO' && o.status !== 'CANCELADO'
    )
    return { ...table, order: tableOrder }
  })
})

const isModalOpen = ref(false)
const isTakeOrderOpen = ref(false)
const selectedTableId = ref<number | null>(null)
const isSubmitting = ref(false)
const paymentSuccess = ref(false)
const lastComprobanteId = ref<number | null>(null)

// URL base del backend (para abrir el comprobante en nueva pestaña)
const config = useRuntimeConfig()
const backendUrl = config.public.apiBaseUrl ?? 'http://localhost:8080'

const selectedTable = computed(() => {
  if (selectedTableId.value === null) return null
  return tables.value.find(t => t.id === selectedTableId.value) || null
})

const queryClient = useQueryClient()

// Cuenta de mesa: todas las comandas abiertas de la mesa seleccionada
const { data: tableOrders, isPending: tableOrdersLoading } = useFindActiveOrdersByTable(selectedTableId)
const selectedComanda = ref<Order | null>(null)

// true cuando el mozo está cobrando todas las comandas juntas (una sola boleta)
const payingAccount = ref(false)

// Solo se puede cobrar la cuenta cuando todas las comandas están listas o entregadas
const accountReady = computed(() =>
  (tableOrders.value ?? []).every(o => ['LISTO', 'ENTREGADO'].includes(o.status))
)

// Pedido virtual que junta los productos de todas las comandas de la mesa
// (mismo producto y precio se agrupan sumando cantidades)
const accountOrder = computed<Order | null>(() => {
  const list = tableOrders.value ?? []
  if (list.length < 2) return null
  const merged = new Map<string, OrderProduct>()
  for (const o of list) {
    for (const p of (o.products ?? [])) {
      const key = `${p.id}-${p.priceUnitary}`
      const existing = merged.get(key)
      if (existing) existing.quantity += p.quantity
      else merged.set(key, { ...p })
    }
  }
  const first = list[0]!
  return {
    ...first,
    code: list.map(o => o.code).join(' + '),
    status: 'LISTO' as OrderStatus,
    products: [...merged.values()],
    totalPrice: tableTotal.value
  }
})

const currentOrder = computed<Order | null>(() => {
  if (payingAccount.value && accountOrder.value) return accountOrder.value
  if (selectedComanda.value) return selectedComanda.value
  const list = tableOrders.value ?? []
  return list.length === 1 ? (list[0] ?? null) : null
})

function orderTotal(o: Order): number {
  return (o.products ?? []).reduce((s, p) => s + p.priceUnitary * p.quantity, 0)
}
const tableTotal = computed(() => (tableOrders.value ?? []).reduce((s, o) => s + orderTotal(o), 0))

function formatPrice(v: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(v)
}

function openOrderDetails(table: Table) {
  selectedTableId.value = table.id
  selectedComanda.value = null
  payingAccount.value = false
  isModalOpen.value = true
}

function openTakeOrder(table: Table) {
  selectedTableId.value = table.id
  isTakeOrderOpen.value = true
}

async function handleSubmit(data: ProcessOrderRequest) {
  if (!hasOpenCashbox.value) {
    toast.add({
      title: 'No hay caja abierta',
      description: 'El cajero debe abrir una caja antes de poder cobrar pedidos.',
      color: 'error',
      duration: 5000
    })
    return
  }
  isSubmitting.value = true
  try {
    // Cuenta de mesa: se cobran todas las comandas juntas (una sola venta y boleta)
    const accountIds = payingAccount.value
      ? (tableOrders.value ?? []).map(o => o.id)
      : undefined

    const saleResult = await createSaleMutation.mutateAsync({
      sale: { metodo: data.paymentMethod },
      orderId: accountIds?.[0] ?? data.orderId,
      orderIds: accountIds,
      cashBoxId: activeCashbox.value!.id as number,
      amountReceived: data.paymentMethod === 'EFECTIVO' ? data.amountReceived : undefined,
      comprobante: data.comprobante
    })
    // Guardar el ID del comprobante si fue generado
    lastComprobanteId.value = (saleResult as { comprobanteId?: number })?.comprobanteId ?? null

    // ¿Se cerró la cuenta completa? (cobro conjunto o última comanda abierta)
    const wasLast = payingAccount.value || (tableOrders.value?.length ?? 1) <= 1
    await queryClient.invalidateQueries({ queryKey: ['orders'] }) // refresca la cuenta de mesa
    selectedComanda.value = null
    payingAccount.value = false

    if (wasLast) {
      if (selectedTable.value) await freeTableMutation.mutateAsync(selectedTable.value.id)
      paymentSuccess.value = true
      const delay = lastComprobanteId.value ? 3000 : 2000
      setTimeout(() => {
        isModalOpen.value = false
        paymentSuccess.value = false
        lastComprobanteId.value = null
      }, delay)
    } else {
      toast.add({ title: 'Comanda cobrada', description: 'Quedan comandas por cobrar en la mesa.', color: 'success' })
    }
  } catch {
    toast.add({ title: 'Error al procesar pago', color: 'error' })
  } finally {
    isSubmitting.value = false
  }
}

async function handleTakeOrder(data: TakeOrderRequest) {
  isSubmitting.value = true
  try {
    if (selectedTable.value && !selectedTable.value.occupied) {
      await occupyTableMutation.mutateAsync(selectedTable.value.id)
    }
    await createOrderMutation.mutateAsync({
      tableId: selectedTable.value?.id,
      type: 'SALON',
      customerName: data.customerName || undefined,
      products: data.products.map(item => ({
        id: item.productId,
        quantity: item.quantity,
        name: '',
        priceUnitary: 0
      }))
    })
    isTakeOrderOpen.value = false
    toast.add({ title: '¡Pedido enviado a cocina!', color: 'success' })
  } catch {
    toast.add({ title: 'Error al tomar el pedido', color: 'error' })
  } finally {
    isSubmitting.value = false
  }
}

async function handleCancelOrder(orderId: number) {
  isSubmitting.value = true
  try {
    await cancelOrderMutation.mutateAsync(orderId)
    await queryClient.invalidateQueries({ queryKey: ['orders'] })
    selectedComanda.value = null

    // Si ya no quedan comandas activas en la mesa, se cierra el modal para
    // volver a la grilla, donde se puede tomar la comanda de reemplazo.
    const remaining = (tableOrders.value ?? []).filter(o => o.id !== orderId).length
    if (remaining === 0) isModalOpen.value = false

    toast.add({ title: 'Comanda anulada', color: 'success' })
  } catch {
    toast.add({
      title: 'No se pudo anular',
      description: 'Solo se puede anular un pedido en estado Pendiente.',
      color: 'error'
    })
  } finally {
    isSubmitting.value = false
  }
}

async function handleChangeStatus(orderId: number, status: OrderStatus) {
  try {
    await updateStatusMutation.mutateAsync({ id: orderId, status })
    toast.add({ title: `Estado cambiado a "${status}"`, color: 'success' })
  } catch {
    toast.add({ title: 'Error al cambiar estado', color: 'error' })
  }
}

/** Un solo recorrido calcula los tres contadores sin arrays intermedios */
const tableCounts = computed(() => {
  let occupied = 0, pending = 0, ready = 0
  for (const t of tables.value) {
    if (t.occupied || t.order) occupied++
    if (t.order?.status === 'PENDIENTE') pending++
    if (t.order?.status === 'LISTO') ready++
  }
  return { occupied, pending, ready }
})

const stats = computed(() => [
  { title: 'Mesas Ocupadas', value: tableCounts.value.occupied, icon: 'i-lucide-users' },
  { title: 'Órdenes Pendientes', value: tableCounts.value.pending, icon: 'i-lucide-clock-alert' },
  { title: 'Órdenes Listas', value: tableCounts.value.ready, icon: 'i-lucide-check' }
])
</script>

<style scoped>
.payment-success-enter-active {
  animation: pop-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.payment-success-leave-active {
  animation: fade-out 0.2s ease-in;
}

@keyframes pop-in {
  from { opacity: 0; transform: scale(0.7); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes fade-out {
  from { opacity: 1; }
  to   { opacity: 0; }
}
</style>
