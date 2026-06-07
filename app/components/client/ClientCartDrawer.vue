<script setup lang="ts">
import { computed } from 'vue'

interface CartItem {
  productId: number
  name: string
  priceUnitary: number
  quantity: number
}

const props = defineProps<{
  items: CartItem[]
  loading?: boolean
}>()

const emit = defineEmits<{
  updateQuantity: [productId: number, quantity: number]
  confirm: []
}>()

const isOpen = defineModel<boolean>('open', { default: false })

const totalItems = computed(() => props.items.reduce((sum, i) => sum + i.quantity, 0))
const total = computed(() => props.items.reduce((sum, i) => sum + i.priceUnitary * i.quantity, 0))

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>

<template>
  <USlideover v-model:open="isOpen" title="Tu pedido" side="right">
    <!-- Floating action button (cart trigger) -->
    <button
      v-motion
      :hovered="{ scale: 1.04 }"
      :tapped="{ scale: 0.95 }"
      type="button"
      class="kantus-cart-fab"
      :class="totalItems > 0 && 'has-items'"
      @click="isOpen = true"
    >
      <UIcon name="i-lucide-shopping-cart" class="h-6 w-6 text-white" />
      <Transition
        enter-active-class="transition-all duration-300"
        enter-from-class="scale-0 opacity-0"
        enter-to-class="scale-100 opacity-100"
        leave-active-class="transition-all duration-200"
        leave-from-class="scale-100"
        leave-to-class="scale-0 opacity-0"
      >
        <span
          v-if="totalItems > 0"
          :key="totalItems"
          class="absolute -top-1 -right-1 min-h-5 min-w-5 px-1.5 inline-flex items-center justify-center rounded-full text-[11px] font-extrabold text-white ring-2 ring-default tabular-nums animate-count-bounce"
          style="background: linear-gradient(135deg, #ef4444, #b91c1c);"
        >
          {{ totalItems }}
        </span>
      </Transition>
    </button>

    <template #body>
      <div class="flex flex-col h-full">
        <!-- Empty -->
        <div v-if="items.length === 0" class="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 gap-3">
          <div class="relative">
            <div class="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
            <UIcon name="i-lucide-shopping-cart" class="relative h-16 w-16 text-primary/70" />
          </div>
          <p class="text-base font-bold text-highlighted mt-2">
            Tu carrito está vacío
          </p>
          <p class="text-sm text-muted">
            Agrega productos desde la carta para empezar
          </p>
        </div>

        <!-- Items -->
        <div v-else class="flex-1 overflow-y-auto -mx-1 px-1 space-y-2.5">
          <div
            v-for="(item, idx) in items"
            :key="item.productId"
            v-motion
            :initial="{ opacity: 0, x: 20 }"
            :enter="{ opacity: 1, x: 0, transition: { duration: 300, delay: idx * 50 } }"
            class="flex items-center gap-3 p-3 rounded-2xl border border-default/40 bg-elevated/40"
          >
            <!-- Name + unit price -->
            <div class="flex-1 min-w-0">
              <p class="text-sm font-bold text-highlighted truncate leading-tight">
                {{ item.name }}
              </p>
              <p class="text-[11px] text-muted mt-0.5">
                {{ formatPrice(item.priceUnitary) }} c/u
              </p>
            </div>

            <!-- Stepper -->
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                v-motion
                :tapped="{ scale: 0.9 }"
                type="button"
                class="kantus-stepper-btn"
                :title="item.quantity > 1 ? 'Quitar uno' : 'Quitar'"
                @click="emit('updateQuantity', item.productId, item.quantity - 1)"
              >
                <UIcon :name="item.quantity > 1 ? 'i-lucide-minus' : 'i-lucide-trash-2'" class="h-4 w-4" />
              </button>
              <span class="min-w-[1.5rem] text-center text-sm font-extrabold text-highlighted tabular-nums">
                {{ item.quantity }}
              </span>
              <button
                v-motion
                :tapped="{ scale: 0.9 }"
                type="button"
                class="kantus-stepper-btn is-primary"
                title="Agregar uno"
                @click="emit('updateQuantity', item.productId, item.quantity + 1)"
              >
                <UIcon name="i-lucide-plus" class="h-4 w-4" />
              </button>
            </div>

            <!-- Line total -->
            <span class="hidden sm:inline text-sm font-extrabold text-primary tabular-nums shrink-0 w-20 text-right">
              {{ formatPrice(item.priceUnitary * item.quantity) }}
            </span>
          </div>
        </div>

        <!-- Footer (sticky bottom for thumb) -->
        <div
          v-if="items.length > 0"
          class="border-t border-default/40 pt-4 mt-3 space-y-3 sticky bottom-0 -mx-4 px-4 -mb-4 pb-4 bg-default/95 backdrop-blur-md"
        >
          <div class="flex justify-between items-center">
            <span class="text-[10px] font-bold tracking-[0.22em] uppercase text-muted">Total</span>
            <span class="text-2xl font-extrabold text-ember-gradient tabular-nums">
              {{ formatPrice(total) }}
            </span>
          </div>
          <button
            v-motion
            :hovered="{ scale: 1.01 }"
            :tapped="{ scale: 0.97 }"
            type="button"
            class="kantus-btn-primary shimmer-on-hover w-full"
            :disabled="loading"
            @click="emit('confirm')"
          >
            <UIcon v-if="loading" name="i-lucide-loader-2" class="h-5 w-5 animate-spin" />
            <UIcon v-else name="i-lucide-check" class="h-5 w-5" />
            Confirmar pedido
          </button>
        </div>
      </div>
    </template>
  </USlideover>
</template>

<style scoped>
.kantus-cart-fab {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom, 0) + 1.25rem);
  right: 1.25rem;
  z-index: 50;
  width: 60px;
  height: 60px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gradient-ember);
  box-shadow:
    0 14px 40px -10px rgba(234, 88, 12, 0.55),
    0 0 22px -6px rgba(245, 158, 11, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  transition: box-shadow 0.3s ease, transform 0.2s ease;
  cursor: pointer;
}
.kantus-cart-fab.has-items {
  animation: cart-pulse 2.5s ease-in-out infinite;
}
@keyframes cart-pulse {
  0%, 100% {
    box-shadow:
      0 14px 40px -10px rgba(234, 88, 12, 0.55),
      0 0 22px -6px rgba(245, 158, 11, 0.45),
      inset 0 1px 0 rgba(255, 255, 255, 0.18);
  }
  50% {
    box-shadow:
      0 18px 50px -10px rgba(234, 88, 12, 0.75),
      0 0 36px -6px rgba(245, 158, 11, 0.65),
      inset 0 1px 0 rgba(255, 255, 255, 0.22);
  }
}

.kantus-stepper-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--surface-border);
  color: var(--ui-text);
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
:global(html:not(.dark)) .kantus-stepper-btn {
  background: rgba(255, 255, 255, 0.7);
}
.kantus-stepper-btn:hover {
  background: rgba(245, 158, 11, 0.10);
  border-color: rgba(245, 158, 11, 0.35);
  color: rgba(245, 158, 11, 1);
}
.kantus-stepper-btn.is-primary {
  background: var(--gradient-ember);
  border-color: transparent;
  color: #fff;
  box-shadow:
    0 4px 12px -4px rgba(234, 88, 12, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
}
.kantus-stepper-btn.is-primary:hover {
  box-shadow:
    0 6px 18px -4px rgba(234, 88, 12, 0.70),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}
</style>
