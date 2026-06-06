<template>
  <!-- Sin alertas -->
  <div
    v-if="!lowStockProducts.length && !expiringProducts.length && !expiredProducts.length"
    class="flex items-center gap-2 px-3 py-2 rounded-lg bg-success/5 border border-success/20 text-xs text-success font-medium"
  >
    <UIcon name="i-lucide-circle-check" class="w-3.5 h-3.5 shrink-0" />
    Todo el stock está en orden. Sin alertas.
  </div>

  <!-- Con alertas -->
  <div v-else class="flex flex-col gap-2">

    <!-- VENCIDOS -->
    <div v-if="expiredProducts.length" class="rounded-lg border border-error/30 bg-error/5 overflow-hidden">
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-left"
        @click="openExpired = !openExpired"
      >
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-circle-x" class="w-3.5 h-3.5 text-error shrink-0" />
          <span class="text-xs font-bold text-error uppercase tracking-wide">
            Vencidos — {{ expiredProducts.length }} insumo{{ expiredProducts.length !== 1 ? 's' : '' }}
          </span>
          <span class="text-xs text-error/70">Registra una MERMA y luego una ENTRADA con fecha actualizada</span>
        </div>
        <UIcon :name="openExpired ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="w-3.5 h-3.5 text-error/60 shrink-0" />
      </button>
      <div v-if="openExpired" class="border-t border-error/20 px-3 py-2 flex flex-wrap gap-2">
        <div
          v-for="p in expiredProducts"
          :key="p.id"
          class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error/10 border border-error/20 text-xs"
        >
          <UIcon name="i-lucide-package" class="w-3 h-3 text-error/70 shrink-0" />
          <span class="font-semibold text-error">{{ p.name }}</span>
          <span class="text-error/60">· venció {{ formatDate(p.fechaVencimiento!) }}</span>
        </div>
      </div>
    </div>

    <!-- BAJO STOCK -->
    <div v-if="lowStockProducts.length" class="rounded-lg border border-warning/30 bg-warning/5 overflow-hidden">
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-left"
        @click="openLow = !openLow"
      >
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-triangle-alert" class="w-3.5 h-3.5 text-warning shrink-0" />
          <span class="text-xs font-bold text-warning uppercase tracking-wide">
            Bajo stock — {{ lowStockProducts.length }} insumo{{ lowStockProducts.length !== 1 ? 's' : '' }}
          </span>
          <span class="text-xs text-warning/70">Ver tab Reposición para saber a quién pedir</span>
        </div>
        <UIcon :name="openLow ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="w-3.5 h-3.5 text-warning/60 shrink-0" />
      </button>
      <div v-if="openLow" class="border-t border-warning/20 px-3 py-2 flex flex-wrap gap-2">
        <div
          v-for="p in lowStockProducts"
          :key="p.id"
          class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/10 border border-warning/20 text-xs"
        >
          <UIcon name="i-lucide-package" class="w-3 h-3 text-warning/70 shrink-0" />
          <span class="font-semibold text-warning">{{ p.name }}</span>
          <span class="text-warning/60">· {{ p.cantidad }}/{{ p.stockMinimo }} {{ p.unitary }}</span>
        </div>
      </div>
    </div>

    <!-- POR VENCER -->
    <div v-if="expiringProducts.length" class="rounded-lg border border-orange-400/30 bg-orange-400/5 overflow-hidden">
      <button
        class="w-full flex items-center justify-between px-3 py-2 text-left"
        @click="openExpiring = !openExpiring"
      >
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-calendar-clock" class="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span class="text-xs font-bold text-orange-400 uppercase tracking-wide">
            Por vencer — {{ expiringProducts.length }} insumo{{ expiringProducts.length !== 1 ? 's' : '' }}
          </span>
          <span class="text-xs text-orange-400/70">En los próximos {{ threshold }} días</span>
        </div>
        <UIcon :name="openExpiring ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="w-3.5 h-3.5 text-orange-400/60 shrink-0" />
      </button>
      <div v-if="openExpiring" class="border-t border-orange-400/20 px-3 py-2 flex flex-wrap gap-2">
        <div
          v-for="p in expiringProducts"
          :key="p.id"
          class="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-400/10 border border-orange-400/20 text-xs"
        >
          <UIcon name="i-lucide-clock" class="w-3 h-3 text-orange-400/70 shrink-0" />
          <span class="font-semibold text-orange-400">{{ p.name }}</span>
          <span class="text-orange-400/60">· {{ getDaysUntilExpiry(p.fechaVencimiento!) }}d restantes</span>
        </div>
      </div>
    </div>

  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import type { ProductInventory } from '~/types'

const props = defineProps<{
  products: ProductInventory[]
  daysThreshold?: number
}>()

const threshold = computed(() => props.daysThreshold ?? 7)

// Estado de colapso — vencidos abierto por defecto, los demás cerrados
const openExpired  = ref(true)
const openLow      = ref(false)
const openExpiring = ref(false)

const lowStockProducts = computed(() =>
  props.products.filter(p => p.status && (p as any).stockBajo)
)

const expiringProducts = computed(() =>
  props.products.filter(p => {
    if (!p.status || !p.fechaVencimiento) return false
    const days = getDaysUntilExpiry(p.fechaVencimiento)
    return days >= 0 && days <= threshold.value
  })
)

const expiredProducts = computed(() =>
  props.products.filter(p => {
    if (!p.status || !p.fechaVencimiento) return false
    return getDaysUntilExpiry(p.fechaVencimiento) < 0
  })
)

function getDaysUntilExpiry(date: string | Date): number {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000)
}

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>
