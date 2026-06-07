<script lang="ts" setup>
import { reactive, watch } from 'vue'
import type { CategoryInventory, Supplier } from '~/types'
import { productInventorySchema, type ProductInventoryRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  categories: CategoryInventory[]
  suppliers: Supplier[]
  initialData?: Partial<ProductInventoryRequest>
}>()

const emit = defineEmits<{
  submit: [data: ProductInventoryRequest]
  cancel: []
}>()

const unitOptions = [
  { label: 'Unidad', value: 'Unidad' },
  { label: 'Kilogramo', value: 'Kilogramo' },
  { label: 'Gramo', value: 'Gramo' },
  { label: 'Litro', value: 'Litro' },
  { label: 'Mililitro', value: 'Mililitro' }
]

const state = reactive<ProductInventoryRequest>({
  name: props.initialData?.name ?? '',
  description: props.initialData?.description ?? '',
  categoryId: props.initialData?.categoryId ?? (undefined as unknown as number),
  unitary: props.initialData?.unitary ?? 'Unidad',
  cantidad: props.initialData?.cantidad ?? 0,
  stockMinimo: props.initialData?.stockMinimo ?? 5,
  fechaVencimiento: props.initialData?.fechaVencimiento ?? undefined,
  supplierId: props.initialData?.supplierId ?? (undefined as unknown as number)
})

watch(() => props.initialData, (d) => {
  if (!d) return
  state.name = d.name ?? ''
  state.description = d.description ?? ''
  state.categoryId = d.categoryId ?? (undefined as unknown as number)
  state.unitary = d.unitary ?? 'Unidad'
  state.cantidad = d.cantidad ?? 0
  state.stockMinimo = d.stockMinimo ?? 5
  state.fechaVencimiento = d.fechaVencimiento ?? undefined
  state.supplierId = d.supplierId ?? (undefined as unknown as number)
}, { immediate: true })

const { errorOf, touch, touchAll, validate } = useKantusForm(productInventorySchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <KantusInput
      v-model="state.name"
      label="Nombre"
      icon="i-lucide-package"
      placeholder="Ej. Pollo entero"
      required
      :error="errorOf('name')"
      @blur="touch('name')"
    />

    <KantusTextarea
      v-model="state.description"
      label="Descripción"
      icon="i-lucide-align-left"
      placeholder="Descripción opcional"
      :rows="2"
      :error="errorOf('description')"
      @blur="touch('description')"
    />

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <KantusSelect
        v-model="state.categoryId"
        label="Categoría"
        icon="i-lucide-folder"
        :options="categories"
        value-key="id"
        label-key="name"
        placeholder="Seleccionar"
        required
        :error="errorOf('categoryId')"
        @blur="touch('categoryId')"
      />

      <KantusSelect
        v-model="state.unitary"
        label="Unidad de medida"
        icon="i-lucide-ruler"
        :options="unitOptions"
        required
        :error="errorOf('unitary')"
        @blur="touch('unitary')"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <!-- En modo edición el stock es solo lectura; se modifica via movimientos -->
      <div v-if="props.initialData" class="flex flex-col gap-1">
        <div class="kantus-input has-icon opacity-60 pointer-events-none select-none">
          <UIcon name="i-lucide-hash" class="kantus-input-icon" />
          <input
            type="text"
            :value="state.cantidad"
            disabled
            placeholder="0"
          >
          <label>Stock actual</label>
        </div>
        <p class="text-[11px] text-muted ml-1 flex items-center gap-1">
          <UIcon name="i-lucide-info" class="w-3 h-3 shrink-0" />
          Para modificar el stock, registra una Entrada o Salida.
        </p>
      </div>
      <KantusInput
        v-else
        v-model="state.cantidad"
        label="Cantidad inicial"
        type="number"
        inputmode="numeric"
        icon="i-lucide-hash"
        :min="0"
        placeholder="0"
        required
        :error="errorOf('cantidad')"
        @blur="touch('cantidad')"
      />

      <KantusInput
        v-model="state.stockMinimo"
        label="Stock mínimo (alerta)"
        type="number"
        inputmode="numeric"
        icon="i-lucide-triangle-alert"
        :min="0"
        placeholder="5"
        required
        :error="errorOf('stockMinimo')"
        @blur="touch('stockMinimo')"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <KantusInput
        v-model="state.fechaVencimiento"
        label="Fecha de vencimiento"
        type="date"
        icon="i-lucide-calendar"
        :error="errorOf('fechaVencimiento')"
        @blur="touch('fechaVencimiento')"
      />

      <div class="flex flex-col gap-1">
        <KantusSelect
          v-model="state.supplierId"
          label="Proveedor *"
          icon="i-lucide-truck"
          :options="suppliers.map(s => ({ label: s.nombre, value: s.id }))"
          placeholder="Seleccionar proveedor…"
          required
          :error="errorOf('supplierId')"
          @blur="touch('supplierId')"
        />
        <p v-if="!suppliers.length" class="text-xs text-warning flex items-center gap-1 pl-1 mt-0.5">
          <UIcon name="i-lucide-alert-triangle" class="w-3 h-3 shrink-0" />
          Sin proveedores. Agrega uno primero desde la pestaña Proveedores.
        </p>
      </div>
    </div>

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
        <UIcon v-else name="i-lucide-plus" class="h-4 w-4" />
        {{ props.initialData ? 'Guardar cambios' : 'Crear producto' }}
      </button>
    </div>
  </form>
</template>
