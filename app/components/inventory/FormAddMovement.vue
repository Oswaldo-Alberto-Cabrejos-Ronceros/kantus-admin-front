<script lang="ts" setup>
import { movementInventorySchema, type MovementInventoryRequest } from '~/utils/validations'
import type { ProductInventory } from '~/types'
import { reactive, ref, computed, watch } from 'vue'

const props = defineProps<{
  loading?: boolean
  products: ProductInventory[]
  initialProductId?: number
  initialTipo?: 'ENTRADA' | 'SALIDA' | 'MERMA'
}>()

const emit = defineEmits<{
  submit: [data: MovementInventoryRequest]
  cancel: []
}>()

const movementTypes = [
  { label: 'Entrada', value: 'ENTRADA' as const, icon: 'i-lucide-arrow-down-to-line' },
  { label: 'Salida',  value: 'SALIDA'  as const, icon: 'i-lucide-arrow-up-from-line' },
  { label: 'Merma',   value: 'MERMA'   as const, icon: 'i-lucide-trash-2' }
]

const state = reactive<MovementInventoryRequest>({
  tipo: props.initialTipo ?? 'ENTRADA',
  productInventoryId: props.initialProductId ?? (undefined as unknown as number),
  cantidad: undefined as unknown as number,
  razon: '',
  fechaVencimiento: undefined
})

// Cuando se abre el modal con un producto pre-seleccionado, aplicarlo
watch(() => props.initialProductId, (id) => {
  if (id !== undefined) state.productInventoryId = id
}, { immediate: true })

watch(() => props.initialTipo, (tipo) => {
  if (tipo !== undefined) state.tipo = tipo
}, { immediate: true })

// ── Filtro por categoría ──────────────────────────────────────────────────────
const selectedCategoryId = ref<number | null>(null)

const availableCategories = computed(() => {
  const seen = new Map<number, string>()
  for (const p of props.products) {
    if (p.categoryId && p.categoryName && !seen.has(p.categoryId)) {
      seen.set(p.categoryId, p.categoryName)
    }
  }
  return [...seen.entries()].map(([id, name]) => ({ id, name }))
})

const filteredProducts = computed(() =>
  selectedCategoryId.value === null
    ? props.products
    : props.products.filter(p => p.categoryId === selectedCategoryId.value)
)

function onCategoryChange() {
  const still = filteredProducts.value.find(p => p.id === state.productInventoryId)
  if (!still) state.productInventoryId = undefined as unknown as number
}

const selectedProduct = computed(() =>
  props.products.find(p => p.id === state.productInventoryId) ?? null
)
const selectedUnit = computed(() => selectedProduct.value?.unitary ?? '')
const selectedSupplierName = computed(() => selectedProduct.value?.supplierName ?? '')

// ── Placeholder de razón según tipo ──────────────────────────────────────────
const razonPlaceholder = computed(() => {
  if (state.tipo === 'ENTRADA') return 'Ej. Compra semanal de insumos'
  if (state.tipo === 'MERMA') return 'Ej. Pollo vencido antes de tiempo'
  return 'Ej. Ajuste de inventario'
})

const { errorOf, touch, touchAll, validate } = useKantusForm(movementInventorySchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <KantusRadioPills
      v-model="state.tipo"
      label="Tipo de movimiento"
      :options="movementTypes"
      :error="errorOf('tipo')"
    />

    <!-- Filtro por categoría de insumo -->
    <div class="flex flex-col gap-1.5">
      <label class="text-sm font-medium text-default">Filtrar por categoría</label>
      <div class="flex flex-wrap gap-1.5">
        <button
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
          :class="selectedCategoryId === null
            ? 'bg-primary text-white border-primary'
            : 'border-default text-muted hover:text-default hover:bg-elevated'"
          @click="selectedCategoryId = null; onCategoryChange()"
        >
          Todas
        </button>
        <button
          v-for="cat in availableCategories"
          :key="cat.id"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
          :class="selectedCategoryId === cat.id
            ? 'bg-primary text-white border-primary'
            : 'border-default text-muted hover:text-default hover:bg-elevated'"
          @click="selectedCategoryId = cat.id; onCategoryChange()"
        >
          {{ cat.name }}
        </button>
      </div>
    </div>

    <!-- Selector de insumo filtrado -->
    <div class="flex flex-col gap-1.5">
      <KantusSelect
        v-model="state.productInventoryId"
        label="Insumo"
        icon="i-lucide-package"
        :options="filteredProducts"
        value-key="id"
        label-key="name"
        placeholder="Seleccione un insumo…"
        required
        :error="errorOf('productInventoryId')"
        @blur="touch('productInventoryId')"
      />
      <!-- Info del insumo seleccionado -->
      <div v-if="selectedProduct" class="flex items-center justify-between px-3 py-2 rounded-lg bg-elevated/60 border border-default/60 text-xs">
        <div class="flex items-center gap-3">
          <span class="text-muted">Unidad: <strong class="text-default">{{ selectedUnit }}</strong></span>
          <span class="text-muted">Stock actual: <strong class="text-default">{{ selectedProduct.cantidad }} {{ selectedUnit }}</strong></span>
        </div>
        <div v-if="selectedSupplierName" class="flex items-center gap-1 text-muted">
          <UIcon name="i-lucide-truck" class="w-3 h-3 shrink-0" />
          <span>{{ selectedSupplierName }}</span>
        </div>
        <div v-else class="flex items-center gap-1 text-warning">
          <UIcon name="i-lucide-alert-triangle" class="w-3 h-3 shrink-0" />
          <span>Sin proveedor asignado</span>
        </div>
      </div>
    </div>

    <KantusInput
      v-model="state.cantidad"
      :label="`Cantidad${selectedUnit ? ` (${selectedUnit})` : ''}`"
      type="number"
      inputmode="decimal"
      icon="i-lucide-hash"
      :step="0.001"
      :min="0"
      placeholder="0"
      required
      :error="errorOf('cantidad')"
      @blur="touch('cantidad')"
    />

    <!-- Fecha de vencimiento del nuevo lote (solo ENTRADA) -->
    <div v-if="state.tipo === 'ENTRADA'" class="flex flex-col gap-1">
      <KantusInput
        v-model="state.fechaVencimiento"
        label="Vencimiento del nuevo lote"
        type="date"
        icon="i-lucide-calendar"
        :error="errorOf('fechaVencimiento')"
      />
      <p class="text-xs text-muted pl-1">
        <UIcon name="i-lucide-info" class="w-3 h-3 inline mr-0.5" />
        Opcional. Si se ingresa, actualiza la fecha del insumo con la del nuevo lote.
      </p>
    </div>

    <KantusInput
      v-model="state.razon"
      label="Razón"
      icon="i-lucide-message-square-text"
      :placeholder="razonPlaceholder"
      required
      :error="errorOf('razon')"
      @blur="touch('razon')"
    />

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-2">
      <button type="button" class="kantus-btn-ghost" @click="$emit('cancel')">
        Cancelar
      </button>
      <button
        v-motion
        :hovered="{ scale: 1.015 }"
        :tapped="{ scale: 0.97 }"
        type="submit"
        :disabled="loading"
        class="kantus-btn-primary shimmer-on-hover"
      >
        <UIcon v-if="loading" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
        <UIcon v-else name="i-lucide-arrow-right" class="h-4 w-4" />
        Registrar
      </button>
    </div>
  </form>
</template>
