<script lang="ts" setup>
import { reactive, watch } from 'vue'
import type { Category } from '~/types'
import { categorySchema, type CategoryRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  initialData?: Category
}>()

const emit = defineEmits<{
  submit: [data: CategoryRequest]
  edit: [id: number, data: CategoryRequest]
  cancel: []
}>()

const state = reactive<CategoryRequest>({
  name: props.initialData?.name || '',
  description: props.initialData?.description || ''
})

watch(() => props.initialData, (newData) => {
  state.name = newData?.name ?? ''
  state.description = newData?.description ?? ''
})

const { errorOf, touch, touchAll, validate } = useKantusForm(categorySchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  if (props.initialData?.id) emit('edit', props.initialData.id, { ...state })
  else emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <KantusInput
      v-model="state.name"
      label="Nombre de la categoría"
      icon="i-lucide-tag"
      placeholder="Ej. Pollo a la Brasa"
      required
      :error="errorOf('name')"
      @blur="touch('name')"
    />

    <KantusTextarea
      v-model="state.description"
      label="Descripción"
      icon="i-lucide-align-left"
      placeholder="Platos a base de pollo a la brasa…"
      :rows="3"
      :maxlength="256"
      required
      :error="errorOf('description')"
      @blur="touch('description')"
    />

    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-2">
      <button
        type="button"
        class="kantus-btn-ghost"
        @click="$emit('cancel')"
      >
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
        {{ initialData ? 'Actualizar' : 'Crear' }} categoría
      </button>
    </div>
  </form>
</template>
