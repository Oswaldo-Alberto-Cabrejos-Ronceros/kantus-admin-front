<script lang="ts" setup>
import { reactive, watch } from 'vue'
import { tableSchema, type TableRequest } from '~/utils/validations'
import type { Table } from '~/types'

const props = defineProps<{
  loading?: boolean
  initialData?: Table | null
}>()

const emit = defineEmits<{
  submit: [data: TableRequest]
  cancel: []
}>()

const state = reactive<TableRequest>({
  name: '',
  capacity: 4
})

watch(() => props.initialData, (newData) => {
  state.name = newData?.name ?? ''
  state.capacity = newData?.capacity ?? 4
}, { immediate: true })

const { errorOf, touch, touchAll, validate } = useKantusForm(tableSchema, state)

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
      label="Nombre de la mesa"
      icon="i-lucide-armchair"
      placeholder="Ej. Mesa 1"
      required
      :error="errorOf('name')"
      @blur="touch('name')"
    />

    <KantusInput
      v-model="state.capacity"
      label="Capacidad (personas)"
      type="number"
      inputmode="numeric"
      icon="i-lucide-users"
      :step="1"
      :min="1"
      placeholder="4"
      required
      :error="errorOf('capacity')"
      @blur="touch('capacity')"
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
        <UIcon v-else :name="initialData ? 'i-lucide-save' : 'i-lucide-plus'" class="h-4 w-4" />
        {{ initialData ? 'Guardar cambios' : 'Crear mesa' }}
      </button>
    </div>
  </form>
</template>
