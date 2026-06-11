<template>
  <div
    v-motion
    :initial="{ opacity: 0, y: 18, scale: 0.97 }"
    :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 450, type: 'spring', stiffness: 180, damping: 18 } }"
    :hovered="{ y: -4 }"
    class="kantus-order group relative overflow-hidden rounded-2xl border"
    :class="[statusInfo.borderClass, statusInfo.bgClass]"
  >
    <!-- Status accent strip (left edge) -->
    <span class="absolute left-0 top-0 bottom-0 w-1" :class="statusInfo.stripClass" />
    <!-- Ambient glow blob -->
    <span class="absolute -top-12 -right-12 h-40 w-40 rounded-full pointer-events-none opacity-40 blur-3xl" :class="statusInfo.glowBgClass" />

    <!-- Header -->
    <div class="relative px-5 pt-4 pb-3 border-b border-default/40">
      <div class="flex items-center justify-between mb-2.5">
        <div class="flex items-baseline gap-2">
          <span class="text-[10px] font-semibold tracking-[0.22em] uppercase text-muted">Pedido</span>
          <h3 class="text-lg font-extrabold text-highlighted leading-none">
            #{{ code }}
          </h3>
        </div>
        <span class="text-[11px] text-muted font-medium">{{ timeAgo }}</span>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <span
          class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
          :class="type === 'DELIVERY'
            ? 'bg-purple-500/10 text-purple-500 ring-1 ring-purple-500/20'
            : 'bg-blue-500/10 text-blue-500 ring-1 ring-blue-500/20'"
        >
          <UIcon :name="type === 'DELIVERY' ? 'i-lucide-bike' : 'i-lucide-utensils-crossed'" class="h-3 w-3" />
          {{ type === 'DELIVERY' ? 'Delivery' : 'Salón' }}
        </span>
        <span
          class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
          :class="statusInfo.badgeClass"
        >
          <span v-if="status === 'PENDIENTE'" class="relative flex h-1.5 w-1.5">
            <span class="absolute inline-flex h-full w-full rounded-full bg-current opacity-70 animate-ping" />
            <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
          </span>
          {{ statusLabels[status] || status }}
        </span>
      </div>
    </div>

    <!-- Body -->
    <div class="relative px-5 py-4 flex flex-col gap-3">
      <!-- Delivery customer -->
      <div v-if="type === 'DELIVERY'" class="text-sm rounded-xl p-3 space-y-1.5 bg-elevated/50 border border-default/40">
        <div v-if="customerName" class="flex items-center gap-2">
          <UIcon name="i-lucide-user" class="h-3.5 w-3.5 text-muted shrink-0" />
          <span class="text-highlighted font-medium truncate">{{ customerName }}</span>
        </div>
        <div v-if="customerPhone" class="flex items-center gap-2 text-muted">
          <UIcon name="i-lucide-phone" class="h-3.5 w-3.5 shrink-0" />
          <span class="text-toned">{{ customerPhone }}</span>
        </div>
        <div v-if="location" class="flex items-start gap-2 text-muted">
          <UIcon name="i-lucide-map-pin" class="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span class="line-clamp-2 text-toned">{{ location }}</span>
        </div>
      </div>

      <div v-if="type === 'SALON' && tableName" class="text-sm rounded-xl bg-elevated/50 border border-default/40 px-3 py-2 flex items-center gap-2">
        <UIcon name="i-lucide-armchair" class="h-4 w-4 text-primary" />
        <span class="font-semibold text-highlighted">{{ tableName }}</span>
      </div>

      <!-- Products -->
      <div>
        <h4 class="text-[10px] font-bold text-muted uppercase tracking-[0.18em] mb-2">
          Productos
        </h4>
        <ul class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          <li
            v-for="(product, index) in products"
            :key="index"
            class="text-sm flex items-baseline gap-2 text-highlighted"
          >
            <span class="inline-flex h-5 min-w-5 px-1.5 items-center justify-center rounded-md text-[11px] font-bold text-primary bg-primary/10 ring-1 ring-primary/20 shrink-0">
              {{ product.quantity }}
            </span>
            <span class="flex-1 truncate">{{ product.name }}</span>
          </li>
        </ul>
      </div>

      <!-- Total -->
      <div class="flex justify-between items-end pt-3 border-t border-default/40">
        <span class="text-[10px] font-bold text-muted uppercase tracking-[0.18em]">Total</span>
        <span class="text-2xl font-extrabold text-ember-gradient leading-none">
          {{ formatPrice(totalPrice) }}
        </span>
      </div>
    </div>

    <!-- Footer / Action -->
    <div class="relative px-5 pb-4 pt-1">
      <button
        v-if="statusInfo.nextStatus && !readonly"
        v-motion
        :hovered="{ scale: 1.015 }"
        :tapped="{ scale: 0.97 }"
        type="button"
        class="relative w-full overflow-hidden rounded-xl py-2.5 text-sm font-semibold text-white shadow-md group/btn shimmer-on-hover"
        :style="statusInfo.actionStyle"
        @click="emit('action', id, statusInfo.nextStatus)"
      >
        <span class="relative z-10 flex items-center justify-center gap-2">
          <UIcon :name="statusInfo.icon" class="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
          {{ statusInfo.actionLabel }}
        </span>
      </button>
      <div v-else-if="readonly && statusInfo.nextStatus" class="text-center text-xs text-muted py-2 flex items-center justify-center gap-1.5">
        <UIcon name="i-lucide-lock" class="h-3.5 w-3.5" />
        <span>Solo cocina puede avanzar el estado</span>
      </div>
      <div v-else class="text-center text-sm text-muted py-2 flex items-center justify-center gap-2">
        <UIcon name="i-lucide-check-circle-2" class="h-4 w-4 text-success" />
        <span>Completado</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useTimeAgo } from '@vueuse/core'
import type { OrderStatus, OrderType } from '~/types'

interface OrderProduct {
  name: string
  quantity: number
}

const props = defineProps<{
  id: number | string
  code: string
  status: OrderStatus
  type: OrderType
  products: OrderProduct[]
  time: string | number | Date
  totalPrice: number
  location?: string
  customerName?: string
  customerPhone?: string
  tableName?: string
  hideDeliverAction?: boolean
  /** Vista solo-lectura: oculta el botón de avanzar estado (para roles que no son cocina) */
  readonly?: boolean
}>()

const emit = defineEmits(['action'])

const timeAgo = useTimeAgo(() => new Date(props.time))

const statusLabels: Record<OrderStatus, string> = {
  PENDIENTE: 'Pendiente',
  PREPARANDO: 'Preparando',
  LISTO: 'Listo',
  CAMINO: 'En Camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado'
}

interface StatusInfo {
  borderClass: string
  bgClass: string
  stripClass: string
  glowBgClass: string
  badgeClass: string
  actionLabel: string
  actionStyle: string
  icon: string
  nextStatus: OrderStatus | ''
}

const statusInfo = computed<StatusInfo>(() => {
  switch (props.status) {
    case 'PENDIENTE':
      return {
        borderClass: 'border-error/30 hover:border-error/50',
        bgClass: 'bg-default',
        stripClass: 'bg-gradient-to-b from-error/80 to-error/30',
        glowBgClass: 'bg-error/40',
        badgeClass: 'bg-error/10 text-error ring-1 ring-error/30',
        actionLabel: 'Iniciar preparación',
        actionStyle: 'background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);',
        icon: 'i-lucide-play',
        nextStatus: 'PREPARANDO'
      }
    case 'PREPARANDO':
      return {
        borderClass: 'border-warning/30 hover:border-warning/50',
        bgClass: 'bg-default',
        stripClass: 'bg-gradient-to-b from-warning/80 to-warning/30',
        glowBgClass: 'bg-warning/40',
        badgeClass: 'bg-warning/10 text-warning ring-1 ring-warning/30',
        actionLabel: 'Marcar listo',
        actionStyle: 'background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);',
        icon: 'i-lucide-check-circle',
        nextStatus: 'LISTO'
      }
    case 'LISTO':
      return {
        borderClass: 'border-success/30 hover:border-success/50',
        bgClass: 'bg-default',
        stripClass: 'bg-gradient-to-b from-success/80 to-success/30',
        glowBgClass: 'bg-success/40',
        badgeClass: 'bg-success/10 text-success ring-1 ring-success/30',
        actionLabel: props.hideDeliverAction ? '' : 'Marcar entregado',
        actionStyle: 'background: linear-gradient(135deg, #22c55e 0%, #15803d 100%);',
        icon: props.hideDeliverAction ? '' : 'i-lucide-package-check',
        nextStatus: props.hideDeliverAction ? '' : 'ENTREGADO'
      }
    case 'CAMINO':
      return {
        borderClass: 'border-info/30 hover:border-info/50',
        bgClass: 'bg-default',
        stripClass: 'bg-gradient-to-b from-info/80 to-info/30',
        glowBgClass: 'bg-info/40',
        badgeClass: 'bg-info/10 text-info ring-1 ring-info/30',
        actionLabel: 'Confirmar entrega',
        actionStyle: 'background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);',
        icon: 'i-lucide-package-check',
        nextStatus: 'ENTREGADO'
      }
    case 'ENTREGADO':
      return {
        borderClass: 'border-default/60',
        bgClass: 'bg-default opacity-75',
        stripClass: 'bg-gradient-to-b from-primary/40 to-primary/10',
        glowBgClass: 'bg-primary/20',
        badgeClass: 'bg-primary/10 text-primary ring-1 ring-primary/30',
        actionLabel: '',
        actionStyle: '',
        icon: '',
        nextStatus: ''
      }
    case 'CANCELADO':
      return {
        borderClass: 'border-default/60',
        bgClass: 'bg-default opacity-60',
        stripClass: 'bg-gradient-to-b from-error/40 to-error/10',
        glowBgClass: 'bg-error/15',
        badgeClass: 'bg-error/10 text-error ring-1 ring-error/30',
        actionLabel: '',
        actionStyle: '',
        icon: '',
        nextStatus: ''
      }
    default:
      return {
        borderClass: 'border-default/60',
        bgClass: 'bg-default',
        stripClass: 'bg-default',
        glowBgClass: 'bg-default',
        badgeClass: 'bg-neutral/10 text-muted ring-1 ring-neutral/30',
        actionLabel: 'Actualizar',
        actionStyle: 'background: linear-gradient(135deg, #6b7280, #374151);',
        icon: 'i-lucide-arrow-right',
        nextStatus: props.status
      }
  }
})

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>

<style scoped>
.kantus-order {
  isolation: isolate;
  backdrop-filter: blur(10px) saturate(140%);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
.kantus-order:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.20),
    0 0 30px -8px rgba(245, 158, 11, 0.25);
}
:global(.dark) .kantus-order:hover {
  box-shadow:
    0 24px 60px -18px rgba(0, 0, 0, 0.65),
    0 0 36px -10px rgba(245, 158, 11, 0.35);
}
</style>
