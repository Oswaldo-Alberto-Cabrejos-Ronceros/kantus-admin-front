<script lang="ts" setup>
import { reactive, ref, watch, computed } from 'vue'
import type { OrderDelivery, OrderDeliveryStatus, ComprobanteType } from '~/types'
import { processDeliveryOrderSchema, type ProcessDeliveryOrderRequest } from '~/utils/validations'

const props = defineProps<{ loading?: boolean, order: OrderDelivery }>()
const emit = defineEmits<{ submit: [data: ProcessDeliveryOrderRequest], cancel: [] }>()

const comprobanteTypes = [
  { label: 'Boleta', value: 'BOLETA' as ComprobanteType, icon: 'i-lucide-receipt' },
  { label: 'Factura', value: 'FACTURA' as ComprobanteType, icon: 'i-lucide-file-text' }
]

const comprobanteState = reactive({
  tipo: 'BOLETA' as ComprobanteType,
  clienteNombre: '',
  clienteDocumento: ''
})

// El cliente activa esto solo si quiere personalizar/imprimir el comprobante
// (mismo comportamiento abrir/cerrar que el formulario de cobro del mozo)
const wantsComprobante = ref(false)

// ─── Status logic ────────────────────────────────────────────────────
const isBeingPrepared = computed(() =>
  ['Pendiente', 'PENDIENTE', 'PREPARANDO', 'Preparando'].includes(props.order.status)
)

const nextStatus = computed<OrderDeliveryStatus | null>(() => {
  if (isBeingPrepared.value) return null
  if (['Listo', 'LISTO'].includes(props.order.status)) return 'Camino'
  if (props.order.status === 'Camino') return 'Entregado'
  return null
})

const canProcessPayment = computed(() => nextStatus.value === 'Entregado')

const statusDisplay = computed(() => {
  const d: Record<string, string> = {
    Pendiente: 'Pendiente', PENDIENTE: 'Pendiente',
    PREPARANDO: 'Preparando', Preparando: 'Preparando',
    Listo: 'Listo', LISTO: 'Listo',
    Camino: 'En camino', CAMINO: 'En camino',
    Entregado: 'Entregado', ENTREGADO: 'Entregado'
  }
  return d[props.order.status] || props.order.status
})

const statusBadgeClass = computed(() => {
  const s = props.order.status
  if (['Pendiente', 'PENDIENTE', 'PREPARANDO', 'Preparando'].includes(s))
    return 'bg-warning/15 text-warning ring-1 ring-warning/30'
  if (['Listo', 'LISTO'].includes(s))
    return 'bg-success/15 text-success ring-1 ring-success/30'
  if (s === 'Camino')
    return 'bg-info/15 text-info ring-1 ring-info/30'
  if (s === 'Entregado')
    return 'bg-success/15 text-success ring-1 ring-success/30'
  return 'bg-neutral/10 text-muted ring-1 ring-neutral/30'
})

// ─── Payment method (pre-selected from client order) ─────────────────
const orderPaymentMethod = computed(() =>
  (props.order.paymentMethod || 'EFECTIVO').toUpperCase()
)
const isEfectivo = computed(() => orderPaymentMethod.value === 'EFECTIVO')

const paymentMethodLabel = computed(() => {
  const labels: Record<string, string> = {
    EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta',
    YAPE: 'Yape', MERCADO_PAGO: 'Mercado Pago'
  }
  return labels[orderPaymentMethod.value] ?? orderPaymentMethod.value
})

const paymentMethodIcon = computed(() => {
  const icons: Record<string, string> = {
    EFECTIVO: 'i-lucide-banknote', TARJETA: 'i-lucide-credit-card',
    YAPE: 'i-lucide-smartphone', MERCADO_PAGO: 'i-lucide-smartphone'
  }
  return icons[orderPaymentMethod.value] ?? 'i-lucide-banknote'
})

// ─── Form state ──────────────────────────────────────────────────────
const getNextStatusValue = (status: string): 'Pendiente' | 'Camino' | 'Entregado' => {
  if (['Listo', 'LISTO'].includes(status)) return 'Camino'
  if (status === 'Camino') return 'Entregado'
  return 'Pendiente'
}

const state = reactive<ProcessDeliveryOrderRequest>({
  orderId: props.order.id,
  status: getNextStatusValue(props.order.status),
  paymentMethod: (props.order.paymentMethod ?? 'EFECTIVO') as ProcessDeliveryOrderRequest['paymentMethod'],
  amountReceived: undefined
})

watch(() => props.order, (o) => {
  state.orderId = o.id
  state.status = getNextStatusValue(o.status)
  state.paymentMethod = (o.paymentMethod ?? 'EFECTIVO') as ProcessDeliveryOrderRequest['paymentMethod']
  state.amountReceived = undefined
})

const { errorOf, touch, touchAll, validate } = useKantusForm(processDeliveryOrderSchema, state)

const vuelto = computed(() => {
  if (!state.amountReceived || state.amountReceived < props.order.totalPrice) return null
  return state.amountReceived - props.order.totalPrice
})

// Para EFECTIVO se exige el monto recibido (>= total) antes de cobrar la entrega
const cashOk = computed(() => {
  if (!canProcessPayment.value) return true
  if (!isEfectivo.value) return true
  return state.amountReceived != null && state.amountReceived >= props.order.totalPrice
})

const updateButtonText = computed(() => {
  if (['Listo', 'LISTO'].includes(props.order.status)) return 'Marcar en camino'
  if (props.order.status === 'Camino') return 'Cobrar y entregar'
  return 'Actualizar'
})

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}

function onSubmit() {
  touchAll()
  if (!validate()) return
  const data: ProcessDeliveryOrderRequest = { ...state }
  if (canProcessPayment.value) {
    // El backend siempre genera una boleta; solo enviamos los datos del cliente si se solicitó comprobante.
    data.comprobante = wantsComprobante.value
      ? {
          tipo: comprobanteState.tipo,
          clienteNombre: comprobanteState.clienteNombre || undefined,
          clienteDocumento: comprobanteState.clienteDocumento || undefined
        }
      : { tipo: 'BOLETA' }
  }
  emit('submit', data)
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="onSubmit">
    <!-- Header -->
    <div class="flex items-center justify-between gap-3 pb-3 border-b border-default/40">
      <div class="min-w-0">
        <p class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">
          Pedido
        </p>
        <h2 class="text-lg font-extrabold text-highlighted truncate">
          {{ order.customerName || 'Cliente' }}
        </h2>
      </div>
      <span
        class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
        :class="statusBadgeClass"
      >
        {{ statusDisplay }}
      </span>
    </div>

    <!-- Alert: still being prepared -->
    <div
      v-if="isBeingPrepared"
      class="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/8 px-3 py-3 text-sm text-warning"
    >
      <UIcon name="i-lucide-clock" class="h-4 w-4 mt-0.5 shrink-0" />
      <span>
        El pedido sigue <strong>en preparación en cocina</strong>. Podrás marcarlo
        En camino una vez que esté listo.
      </span>
    </div>

    <!-- Delivery info -->
    <section class="flex flex-col gap-3">
      <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-muted flex items-center gap-2">
        <span class="h-1 w-6 rounded-full bg-primary" />
        Detalles
      </p>
      <div class="rounded-xl border border-default/40 bg-elevated/30 p-3 space-y-2 text-sm">
        <div class="flex items-start gap-2">
          <UIcon name="i-lucide-map-pin" class="h-4 w-4 text-muted mt-0.5 shrink-0" />
          <span class="text-highlighted">{{ order.address }}</span>
        </div>
        <div v-if="order.customerPhone" class="flex items-center gap-2">
          <UIcon name="i-lucide-phone" class="h-4 w-4 text-muted shrink-0" />
          <span class="text-toned">{{ order.customerPhone }}</span>
        </div>
        <div v-if="order.customerEmail" class="flex items-center gap-2">
          <UIcon name="i-lucide-mail" class="h-4 w-4 text-muted shrink-0" />
          <span class="text-toned truncate">{{ order.customerEmail }}</span>
        </div>
      </div>
    </section>

    <!-- Products -->
    <section v-if="order.products?.length" class="flex flex-col gap-2">
      <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-muted flex items-center gap-2">
        <span class="h-1 w-6 rounded-full bg-primary" />
        Productos
      </p>
      <ul class="flex flex-col gap-2">
        <li
          v-for="product in order.products"
          :key="product.id"
          class="flex items-center gap-3 rounded-xl border border-default/40 bg-elevated/30 px-3 py-2.5"
        >
          <span class="inline-flex h-7 min-w-7 px-2 items-center justify-center rounded-md text-xs font-extrabold text-primary bg-primary/10 ring-1 ring-primary/25 shrink-0">
            {{ product.quantity }}×
          </span>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-highlighted truncate">
              {{ product.name }}
            </p>
            <p class="text-[11px] text-muted">
              {{ formatPrice(product.priceUnitary) }} c/u
            </p>
          </div>
          <span class="text-sm font-extrabold text-primary whitespace-nowrap">
            {{ formatPrice(product.priceUnitary * product.quantity) }}
          </span>
        </li>
      </ul>
    </section>

    <!-- Payment when delivering -->
    <template v-if="canProcessPayment">
      <section class="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex flex-col gap-4">
        <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-primary flex items-center gap-2">
          <UIcon name="i-lucide-banknote" class="h-3.5 w-3.5" />
          Cobro al entregar
        </p>

        <!-- Payment method chosen by client (read-only) -->
        <div class="flex items-center gap-2 text-sm">
          <span class="text-muted">Método:</span>
          <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/10 text-primary ring-1 ring-primary/25 font-semibold">
            <UIcon :name="paymentMethodIcon" class="h-3.5 w-3.5" />
            {{ paymentMethodLabel }}
          </span>
        </div>

        <!-- Amount received (cash only) -->
        <template v-if="isEfectivo">
          <KantusInput
            v-model="state.amountReceived"
            label="Monto recibido (S/)"
            type="number"
            inputmode="decimal"
            icon="i-lucide-banknote"
            :step="0.5"
            :min="0"
            :placeholder="`Mín. ${formatPrice(order.totalPrice)}`"
            :error="errorOf('amountReceived')"
            @blur="touch('amountReceived')"
          />
          <Transition
            enter-active-class="transition-all duration-300"
            enter-from-class="opacity-0 -translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
          >
            <div
              v-if="vuelto !== null && vuelto >= 0"
              class="flex justify-between items-center rounded-xl border border-success/30 bg-success/10 px-4 py-3"
            >
              <span class="font-semibold text-success flex items-center gap-1.5">
                <UIcon name="i-lucide-check-circle-2" class="h-4 w-4" />
                Vuelto
              </span>
              <span class="text-xl font-extrabold text-success tabular-nums">
                {{ formatPrice(vuelto) }}
              </span>
            </div>
          </Transition>
          <p
            v-if="state.amountReceived !== undefined && state.amountReceived !== null && state.amountReceived < order.totalPrice"
            class="text-xs text-error text-center"
          >
            El monto es menor al total
          </p>
          <p
            v-else-if="!state.amountReceived"
            class="text-xs text-warning text-center"
          >
            Ingresa el monto recibido para cobrar
          </p>
        </template>
      </section>

      <!-- Receipt -->
      <section class="rounded-2xl border border-default/40 bg-elevated/20 p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
          <p class="text-[10px] font-bold tracking-[0.22em] uppercase text-primary flex items-center gap-2">
            <UIcon name="i-lucide-receipt" class="h-3.5 w-3.5" />
            Comprobante
          </p>
          <UButton
            size="xs"
            :color="wantsComprobante ? 'primary' : 'neutral'"
            :variant="wantsComprobante ? 'soft' : 'ghost'"
            :icon="wantsComprobante ? 'i-lucide-check-circle' : 'i-lucide-plus-circle'"
            @click="wantsComprobante = !wantsComprobante"
          >
            {{ wantsComprobante ? 'Solicitado' : 'Solicitar' }}
          </UButton>
        </div>
        <p class="text-[11px] text-muted">
          La boleta se genera automáticamente. Completa solo si el cliente necesita datos impresos.
        </p>

        <template v-if="wantsComprobante">
          <KantusRadioPills
            v-model="comprobanteState.tipo"
            :options="comprobanteTypes"
          />

          <KantusInput
            v-model="comprobanteState.clienteNombre"
            :label="comprobanteState.tipo === 'BOLETA' ? 'Nombre (opcional)' : 'Razón social'"
            icon="i-lucide-user"
            :placeholder="comprobanteState.tipo === 'BOLETA' ? 'Público General' : 'Ej. Empresa SAC'"
          />

          <KantusInput
            v-model="comprobanteState.clienteDocumento"
            :label="comprobanteState.tipo === 'BOLETA' ? 'DNI (opcional)' : 'RUC'"
            icon="i-lucide-id-card"
            inputmode="numeric"
            :maxlength="comprobanteState.tipo === 'BOLETA' ? 8 : 11"
            :placeholder="comprobanteState.tipo === 'BOLETA' ? '00000000' : '20123456789'"
          />
        </template>
      </section>
    </template>

    <!-- Total -->
    <div class="flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3">
      <span class="text-[10px] font-bold tracking-[0.22em] uppercase text-muted">Total</span>
      <span class="text-2xl font-extrabold text-ember-gradient">
        {{ formatPrice(order.totalPrice) }}
      </span>
    </div>

    <!-- Footer actions -->
    <div class="flex flex-col gap-2">
      <a
        v-if="order.customerPhone"
        :href="`https://wa.me/51${order.customerPhone}`"
        target="_blank"
        rel="noopener"
        class="inline-flex items-center justify-center gap-2 min-h-12 px-4 py-2.5 rounded-xl bg-success/10 text-success ring-1 ring-success/30 font-semibold text-sm transition-colors hover:bg-success/15"
      >
        <UIcon name="i-lucide-message-circle" class="h-4 w-4" />
        Contactar por WhatsApp
      </a>

      <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-1">
        <button type="button" class="kantus-btn-ghost" @click="$emit('cancel')">
          Cancelar
        </button>
        <button
          v-if="nextStatus"
          v-motion
          :hovered="{ scale: 1.015 }"
          :tapped="{ scale: 0.97 }"
          type="submit"
          :disabled="loading || !cashOk"
          class="kantus-btn-primary shimmer-on-hover"
        >
          <UIcon v-if="loading" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
          <UIcon v-else :name="canProcessPayment ? 'i-lucide-banknote' : 'i-lucide-truck'" class="h-4 w-4" />
          {{ updateButtonText }}
        </button>
      </div>
    </div>
  </form>
</template>
