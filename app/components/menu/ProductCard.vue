<template>
  <div
    v-motion
    :initial="{ opacity: 0, y: 18, scale: 0.96 }"
    :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 420, type: 'spring', stiffness: 200, damping: 18 } }"
    :hovered="{ y: -4 }"
    class="kantus-product group relative rounded-2xl border overflow-hidden flex flex-col"
    :class="status
      ? 'border-default/60 hover:border-primary/45'
      : 'border-default/60 opacity-60'"
  >
    <!-- Image -->
    <div class="relative h-40 overflow-hidden bg-elevated shrink-0">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :alt="name"
        class="w-full h-full object-cover transition-transform duration-[700ms] ease-out group-hover:scale-110"
      >
      <div v-else class="w-full h-full flex items-center justify-center bg-gradient-to-br from-elevated to-accented/20">
        <UIcon name="i-lucide-utensils" class="h-10 w-10 text-muted/40" />
      </div>

      <!-- Bottom gradient overlay for legibility -->
      <span class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />

      <!-- Status overlay -->
      <div v-if="!status" class="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex items-center justify-center">
        <span class="text-[10px] font-extrabold tracking-[0.22em] uppercase text-white bg-black/70 px-3 py-1 rounded-full ring-1 ring-white/20">
          Inactivo
        </span>
      </div>

      <!-- Promotion badge with shimmer -->
      <div v-if="promotion && promotion.status" class="absolute top-2 left-2">
        <span
          class="relative inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase text-white px-2.5 py-1 rounded-full shadow-lg shadow-orange-900/40 overflow-hidden"
          style="background: linear-gradient(135deg, #f59e0b, #ea580c);"
        >
          <UIcon name="i-lucide-flame" class="h-3 w-3" />
          {{ promotion.tipo === 'porcentaje' ? `-${promotion.valor}%` : `S/ ${promotion.valor} OFF` }}
          <span class="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        </span>
      </div>

      <!-- Quick actions (desktop hover) -->
      <div class="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-[-4px] group-hover:translate-y-0">
        <button
          class="h-7 w-7 rounded-lg bg-default/95 backdrop-blur-sm border border-default shadow-md flex items-center justify-center text-muted hover:text-primary hover:scale-110 transition-all"
          title="Editar"
          @click.stop="emit('edit')"
        >
          <UIcon name="i-lucide-pencil" class="h-3.5 w-3.5" />
        </button>
        <button
          :title="status ? 'Desactivar' : 'Activar'"
          class="h-7 w-7 rounded-lg bg-default/95 backdrop-blur-sm border border-default shadow-md flex items-center justify-center transition-all hover:scale-110"
          :class="status ? 'text-muted hover:text-warning' : 'text-muted hover:text-success'"
          @click.stop="emit('toggleStatus')"
        >
          <UIcon :name="status ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-3.5 w-3.5" />
        </button>
        <button
          class="h-7 w-7 rounded-lg bg-default/95 backdrop-blur-sm border border-default shadow-md flex items-center justify-center text-muted hover:text-error hover:scale-110 transition-all"
          title="Eliminar"
          @click.stop="emit('delete')"
        >
          <UIcon name="i-lucide-trash-2" class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Body -->
    <div class="relative flex flex-col gap-1.5 px-3 pt-3 pb-2 flex-1 bg-default">
      <h3 class="text-sm font-extrabold text-highlighted line-clamp-1 leading-snug">
        {{ name }}
      </h3>
      <p class="text-[11px] text-muted line-clamp-2 leading-relaxed flex-1">
        {{ description || '—' }}
      </p>
      <div class="flex items-baseline gap-1.5 mt-1">
        <span v-if="promotion && promotion.status" class="text-[11px] text-muted line-through">
          {{ formatPrice(price) }}
        </span>
        <span class="text-base font-extrabold text-ember-gradient">
          {{ formatPrice(effectivePrice) }}
        </span>
      </div>
    </div>

    <!-- Footer -->
    <div class="relative px-3 pb-3 pt-2 flex items-center justify-between gap-2 border-t border-default/40 bg-default">
      <button
        v-if="!promotion || !promotion.status"
        class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary/90 hover:text-primary bg-primary/8 hover:bg-primary/15 px-2.5 py-1 rounded-lg transition-colors"
        @click.stop="emit('addDiscount')"
      >
        <UIcon name="i-lucide-badge-percent" class="h-3.5 w-3.5" />
        Oferta
      </button>
      <button
        v-else
        class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-error/90 hover:text-error bg-error/8 hover:bg-error/15 px-2.5 py-1 rounded-lg transition-colors"
        @click.stop="emit('removeDiscount')"
      >
        <UIcon name="i-lucide-badge-x" class="h-3.5 w-3.5" />
        Quitar
      </button>

      <!-- Mobile actions -->
      <div class="flex items-center gap-1 md:hidden">
        <button
          class="h-7 w-7 rounded-lg border border-default flex items-center justify-center text-muted hover:text-primary transition-colors"
          @click.stop="emit('edit')"
        >
          <UIcon name="i-lucide-pencil" class="h-3.5 w-3.5" />
        </button>
        <button
          class="h-7 w-7 rounded-lg border border-default flex items-center justify-center transition-colors"
          :class="status ? 'text-muted hover:text-warning' : 'text-muted hover:text-success'"
          @click.stop="emit('toggleStatus')"
        >
          <UIcon :name="status ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-3.5 w-3.5" />
        </button>
        <button
          class="h-7 w-7 rounded-lg border border-default flex items-center justify-center text-muted hover:text-error transition-colors"
          @click.stop="emit('delete')"
        >
          <UIcon name="i-lucide-trash-2" class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Hover gradient border -->
    <span class="kantus-product-border" aria-hidden="true" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { Promotion } from '~/types'

const props = defineProps<{
  id: number
  name: string
  description: string
  price: number
  imageUrl: string
  status: boolean
  promotion?: Promotion
}>()

const emit = defineEmits(['edit', 'delete', 'addDiscount', 'removeDiscount', 'toggleStatus'])

const effectivePrice = computed(() => {
  if (!props.promotion || !props.promotion.status) return props.price
  if (props.promotion.tipo === 'porcentaje') {
    return props.price * (1 - props.promotion.valor / 100)
  }
  return Math.max(0, props.price - props.promotion.valor)
})

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN'
  }).format(value)
}
</script>

<style scoped>
.kantus-product {
  isolation: isolate;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
.kantus-product:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.20),
    0 0 28px -10px rgba(245, 158, 11, 0.30);
}
:global(.dark) .kantus-product:hover {
  box-shadow:
    0 24px 60px -18px rgba(0, 0, 0, 0.60),
    0 0 32px -10px rgba(245, 158, 11, 0.38);
}

.kantus-product-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(135deg,
    rgba(245, 158, 11, 0.55),
    rgba(234, 88, 12, 0.35),
    rgba(124, 29, 29, 0.20));
  padding: 1px;
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
          mask-composite: exclude;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.kantus-product:hover .kantus-product-border {
  opacity: 1;
}
</style>
