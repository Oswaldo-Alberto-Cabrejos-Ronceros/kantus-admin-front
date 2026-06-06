<template>
  <div
    v-motion
    :initial="{ opacity: 0, y: 14, scale: 0.97 }"
    :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 400, type: 'spring', stiffness: 200, damping: 18 } }"
    :hovered="{ y: -3 }"
    :tapped="{ scale: 0.98 }"
    class="kantus-delivery group relative overflow-hidden rounded-2xl border cursor-pointer"
    :class="statusInfo.borderClass"
    @click="$emit('click')"
  >
    <!-- Status strip -->
    <span class="absolute left-0 top-0 bottom-0 w-1" :class="statusInfo.stripClass" />
    <!-- Ambient glow blob -->
    <span class="absolute -top-12 -right-10 h-36 w-36 rounded-full pointer-events-none opacity-40 blur-3xl" :class="statusInfo.glowClass" />

    <div class="relative px-4 py-3.5 flex items-start gap-3">
      <!-- Icon -->
      <div
        class="relative flex h-11 w-11 items-center justify-center rounded-xl shrink-0"
        :class="statusInfo.iconBgClass"
      >
        <UIcon :name="currentIcon" class="h-5 w-5 transition-transform group-hover:scale-110" :class="statusInfo.iconColorClass" />
      </div>

      <!-- Content -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2 mb-1">
          <h3 class="text-sm font-extrabold text-highlighted truncate">
            {{ order.customerName || 'Cliente anónimo' }}
          </h3>
          <span
            class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0"
            :class="statusInfo.badgeClass"
          >
            {{ order.status }}
          </span>
        </div>
        <p v-if="order.address" class="text-[11px] text-muted line-clamp-1 flex items-center gap-1">
          <UIcon name="i-lucide-map-pin" class="h-3 w-3 shrink-0" />
          {{ order.address }}
        </p>
        <div class="flex items-center justify-between mt-2 pt-2 border-t border-default/40">
          <span v-if="order.customerPhone" class="text-[11px] text-toned flex items-center gap-1">
            <UIcon name="i-lucide-phone" class="h-3 w-3" />
            {{ order.customerPhone }}
          </span>
          <span v-else class="text-[11px] text-muted">—</span>
          <span v-if="order.totalPrice !== undefined" class="text-base font-extrabold text-ember-gradient">
            S/ {{ order.totalPrice.toFixed(2) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { OrderDelivery, OrderDeliveryStatus } from '~/types'

const props = defineProps<{ order: OrderDelivery }>()
defineEmits<{ click: [] }>()

interface StatusInfo {
  borderClass: string
  stripClass: string
  glowClass: string
  iconBgClass: string
  iconColorClass: string
  badgeClass: string
}

const statusInfo = computed<StatusInfo>(() => {
  switch (props.order.status) {
    case 'Pendiente':
      return {
        borderClass: 'border-warning/35 hover:border-warning/55',
        stripClass: 'bg-gradient-to-b from-warning/80 to-warning/30',
        glowClass: 'bg-warning/40',
        iconBgClass: 'bg-warning/15 ring-1 ring-warning/30',
        iconColorClass: 'text-warning',
        badgeClass: 'bg-warning/15 text-warning ring-1 ring-warning/30'
      }
    case 'Camino':
      return {
        borderClass: 'border-info/35 hover:border-info/55',
        stripClass: 'bg-gradient-to-b from-info/80 to-info/30',
        glowClass: 'bg-info/40',
        iconBgClass: 'bg-info/15 ring-1 ring-info/30',
        iconColorClass: 'text-info',
        badgeClass: 'bg-info/15 text-info ring-1 ring-info/30'
      }
    case 'Entregado':
      return {
        borderClass: 'border-success/35 hover:border-success/55',
        stripClass: 'bg-gradient-to-b from-success/80 to-success/30',
        glowClass: 'bg-success/40',
        iconBgClass: 'bg-success/15 ring-1 ring-success/30',
        iconColorClass: 'text-success',
        badgeClass: 'bg-success/15 text-success ring-1 ring-success/30'
      }
    default:
      return {
        borderClass: 'border-default/60',
        stripClass: 'bg-default',
        glowClass: 'bg-default',
        iconBgClass: 'bg-elevated ring-1 ring-default',
        iconColorClass: 'text-muted',
        badgeClass: 'bg-neutral/10 text-muted ring-1 ring-neutral/30'
      }
  }
})

const currentIcon = computed(() => {
  const icons: Record<OrderDeliveryStatus, string> = {
    Pendiente: 'i-lucide-package',
    Camino: 'i-lucide-bike',
    Entregado: 'i-lucide-check-circle'
  }
  return icons[props.order.status] || 'i-lucide-package'
})
</script>

<style scoped>
.kantus-delivery {
  background: var(--surface-glass);
  isolation: isolate;
  backdrop-filter: blur(10px) saturate(140%);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
:global(.dark) .kantus-delivery {
  background: rgba(28, 22, 14, 0.55);
}
.kantus-delivery:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.18),
    0 0 26px -10px rgba(245, 158, 11, 0.28);
}
:global(.dark) .kantus-delivery:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.55),
    0 0 30px -10px rgba(245, 158, 11, 0.36);
}
</style>
