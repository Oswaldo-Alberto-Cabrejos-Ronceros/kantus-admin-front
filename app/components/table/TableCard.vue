<template>
  <div
    v-motion
    :initial="{ opacity: 0, y: 16, scale: 0.95 }"
    :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 400, type: 'spring', stiffness: 200, damping: 18 } }"
    :hovered="{ y: -4, scale: 1.015 }"
    :tapped="{ scale: 0.97 }"
    class="kantus-table group relative overflow-hidden rounded-2xl border cursor-pointer"
    :class="[statusInfo.borderClass]"
    @click="$emit('click')"
  >
    <!-- Ambient glow blob -->
    <span
      class="absolute -top-12 -right-12 h-36 w-36 rounded-full pointer-events-none opacity-40 blur-3xl transition-opacity duration-500 group-hover:opacity-70"
      :class="statusInfo.glowBgClass"
    />
    <!-- Status accent strip -->
    <span class="absolute left-0 top-0 bottom-0 w-1" :class="statusInfo.stripClass" />

    <div class="relative px-5 py-4">
      <!-- Top: icon + name + status badge -->
      <div class="flex items-start justify-between gap-3 mb-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="relative flex h-11 w-11 items-center justify-center rounded-xl shrink-0"
            :class="statusInfo.iconBgClass"
          >
            <UIcon
              :name="currentIcon"
              class="h-5 w-5 transition-transform group-hover:scale-110"
              :class="statusInfo.iconColorClass"
            />
            <span
              v-if="isOccupied"
              class="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5"
            >
              <span class="absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping" :class="statusInfo.dotBgClass" />
              <span class="relative inline-flex h-2.5 w-2.5 rounded-full ring-2 ring-default" :class="statusInfo.dotBgClass" />
            </span>
          </div>
          <div class="min-w-0">
            <h3 class="text-base font-extrabold text-highlighted leading-tight truncate">
              {{ tableName }}
            </h3>
            <p class="text-[10px] font-semibold tracking-[0.18em] uppercase mt-0.5" :class="statusInfo.statusTextClass">
              {{ statusDisplay || 'Disponible' }}
            </p>
          </div>
        </div>
      </div>

      <!-- Body: occupied details OR call to action -->
      <div v-if="isOccupied && order" class="space-y-2 pt-2 border-t border-default/40">
        <div class="flex items-center justify-between text-xs">
          <span class="text-muted flex items-center gap-1.5">
            <UIcon name="i-lucide-shopping-bag" class="h-3.5 w-3.5" />
            {{ order.products.length }} producto{{ order.products.length !== 1 ? 's' : '' }}
          </span>
          <span class="text-sm font-bold text-primary">
            {{ formatPrice(order.totalPrice) }}
          </span>
        </div>
        <!-- Agregar otra comanda a la misma mesa (rondas adicionales) -->
        <button
          type="button"
          class="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/30 py-1.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/10"
          @click.stop="$emit('takeOrder')"
        >
          <UIcon name="i-lucide-plus" class="h-3.5 w-3.5" />
          Agregar comanda
        </button>
      </div>
      <div v-else class="pt-2 border-t border-default/40">
        <button
          v-motion
          :hovered="{ scale: 1.02 }"
          :tapped="{ scale: 0.96 }"
          type="button"
          class="relative w-full overflow-hidden rounded-xl py-2 text-xs font-semibold text-white shadow-md shadow-orange-900/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shimmer-on-hover"
          style="background: var(--gradient-ember);"
          @click.stop="$emit('takeOrder')"
        >
          <span class="relative z-10 inline-flex items-center justify-center gap-1.5">
            <UIcon name="i-lucide-plus" class="h-3.5 w-3.5" />
            Tomar pedido
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { Order } from '~/types'

const props = defineProps<{
  tableName: string
  isOccupied: boolean
  order?: Order
}>()

defineEmits<{
  click: []
  takeOrder: []
}>()

const statusDisplay = computed(() => {
  if (!props.order) return ''
  const displays: Record<string, string> = {
    PENDIENTE: 'Pendiente',
    PREPARANDO: 'Preparando',
    LISTO: 'Listo',
    ENTREGADO: 'Entregado',
    CANCELADO: 'Cancelado'
  }
  return displays[props.order.status] || props.order.status
})

interface StatusInfo {
  borderClass: string
  stripClass: string
  glowBgClass: string
  iconBgClass: string
  iconColorClass: string
  statusTextClass: string
  dotBgClass: string
}

const statusInfo = computed<StatusInfo>(() => {
  if (!props.isOccupied) {
    return {
      borderClass: 'border-success/30 hover:border-success/55',
      stripClass: 'bg-gradient-to-b from-success/70 to-success/20',
      glowBgClass: 'bg-success/30',
      iconBgClass: 'bg-success/10 ring-1 ring-success/25',
      iconColorClass: 'text-success',
      statusTextClass: 'text-success',
      dotBgClass: 'bg-success'
    }
  }
  const status = props.order?.status
  switch (status) {
    case 'PENDIENTE':
      return {
        borderClass: 'border-warning/40 hover:border-warning/60',
        stripClass: 'bg-gradient-to-b from-warning/80 to-warning/30',
        glowBgClass: 'bg-warning/40',
        iconBgClass: 'bg-warning/15 ring-1 ring-warning/30',
        iconColorClass: 'text-warning',
        statusTextClass: 'text-warning',
        dotBgClass: 'bg-warning'
      }
    case 'PREPARANDO':
      return {
        borderClass: 'border-info/40 hover:border-info/60',
        stripClass: 'bg-gradient-to-b from-info/80 to-info/30',
        glowBgClass: 'bg-info/40',
        iconBgClass: 'bg-info/15 ring-1 ring-info/30',
        iconColorClass: 'text-info',
        statusTextClass: 'text-info',
        dotBgClass: 'bg-info'
      }
    case 'LISTO':
      return {
        borderClass: 'border-primary/40 hover:border-primary/60',
        stripClass: 'bg-gradient-to-b from-primary/80 to-primary/30',
        glowBgClass: 'bg-primary/40',
        iconBgClass: 'bg-primary/15 ring-1 ring-primary/30',
        iconColorClass: 'text-primary',
        statusTextClass: 'text-primary',
        dotBgClass: 'bg-primary'
      }
    default:
      return {
        borderClass: 'border-default/60',
        stripClass: 'bg-default',
        glowBgClass: 'bg-default',
        iconBgClass: 'bg-elevated ring-1 ring-default',
        iconColorClass: 'text-muted',
        statusTextClass: 'text-muted',
        dotBgClass: 'bg-muted'
      }
  }
})

const currentIcon = computed(() => {
  if (!props.isOccupied || !props.order) return 'i-lucide-armchair'
  const icons: Record<string, string> = {
    PENDIENTE: 'i-lucide-clock-alert',
    PREPARANDO: 'i-lucide-cooking-pot',
    LISTO: 'i-lucide-check',
    ENTREGADO: 'i-lucide-package-check',
    CANCELADO: 'i-lucide-x-circle'
  }
  return icons[props.order.status] || 'i-lucide-armchair'
})

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>

<style scoped>
.kantus-table {
  background: var(--surface-glass);
  isolation: isolate;
  backdrop-filter: blur(10px) saturate(140%);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
:global(.dark) .kantus-table {
  background: rgba(28, 22, 14, 0.55);
}
.kantus-table:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.18),
    0 0 26px -10px rgba(245, 158, 11, 0.30);
}
:global(.dark) .kantus-table:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.55),
    0 0 30px -10px rgba(245, 158, 11, 0.38);
}
</style>
