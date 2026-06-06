<template>
  <div
    v-motion
    :initial="{ opacity: 0, y: 18, scale: 0.96 }"
    :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 420, type: 'spring', stiffness: 200, damping: 18 } }"
    :hovered="{ y: -4 }"
    :tapped="{ scale: 0.97 }"
    class="kantus-client-product group relative overflow-hidden rounded-2xl border border-default/60 cursor-pointer hover:border-primary/45 transition-colors"
    @click="emit('add')"
  >
    <!-- Image -->
    <div class="relative h-40 sm:h-44 overflow-hidden bg-elevated shrink-0">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :alt="name"
        class="w-full h-full object-cover transition-transform duration-[700ms] ease-out group-hover:scale-110"
      >
      <div v-else class="w-full h-full flex items-center justify-center bg-gradient-to-br from-elevated to-accented/20">
        <UIcon name="i-lucide-utensils" class="h-10 w-10 text-muted/40" />
      </div>

      <!-- Bottom gradient for legibility -->
      <span class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />

      <!-- Promo badge with shimmer -->
      <div v-if="promotion && promotion.status" class="absolute top-2.5 left-2.5">
        <span
          class="relative inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase text-white px-2.5 py-1 rounded-full shadow-lg shadow-orange-900/40 overflow-hidden"
          style="background: linear-gradient(135deg, #f59e0b, #ea580c);"
        >
          <UIcon name="i-lucide-flame" class="h-3 w-3" />
          {{ promotion.tipo === 'porcentaje' ? `-${promotion.valor}%` : `S/ ${promotion.valor} OFF` }}
          <span class="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        </span>
      </div>

      <!-- Plus button — always visible on mobile, hover on desktop -->
      <button
        type="button"
        class="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg shadow-orange-900/40 sm:opacity-0 sm:group-hover:opacity-100 sm:translate-y-2 sm:group-hover:translate-y-0 transition-all duration-200"
        style="background: var(--gradient-ember);"
        @click.stop="emit('add')"
      >
        <UIcon name="i-lucide-plus" class="h-5 w-5" />
      </button>
    </div>

    <!-- Body -->
    <div class="relative flex flex-col gap-1.5 px-3.5 pt-3 pb-3.5 bg-default">
      <h3 class="text-sm font-extrabold text-highlighted line-clamp-1 leading-snug">
        {{ name }}
      </h3>
      <p class="text-[11px] text-muted line-clamp-2 leading-relaxed min-h-[2rem]">
        {{ description || '—' }}
      </p>
      <div class="flex items-baseline gap-1.5 mt-1">
        <span v-if="promotion && promotion.status" class="text-[11px] text-muted line-through">
          {{ formatPrice(price) }}
        </span>
        <span class="text-base sm:text-lg font-extrabold text-ember-gradient">
          {{ formatPrice(effectivePrice) }}
        </span>
      </div>
    </div>

    <!-- Hover gradient border -->
    <span class="kantus-client-product-border" aria-hidden="true" />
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
  promotion?: Promotion
}>()

const emit = defineEmits<{
  add: []
}>()

const effectivePrice = computed(() => {
  if (!props.promotion || !props.promotion.status) return props.price
  if (props.promotion.tipo === 'porcentaje') {
    return props.price * (1 - props.promotion.valor / 100)
  }
  return Math.max(0, props.price - props.promotion.valor)
})

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>

<style scoped>
.kantus-client-product {
  isolation: isolate;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
.kantus-client-product:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.20),
    0 0 28px -10px rgba(245, 158, 11, 0.30);
}
:global(.dark) .kantus-client-product:hover {
  box-shadow:
    0 24px 60px -18px rgba(0, 0, 0, 0.60),
    0 0 32px -10px rgba(245, 158, 11, 0.38);
}

.kantus-client-product-border {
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
.kantus-client-product:hover .kantus-client-product-border {
  opacity: 1;
}
</style>
