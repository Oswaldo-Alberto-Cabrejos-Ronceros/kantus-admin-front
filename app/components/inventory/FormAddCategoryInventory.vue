<script lang="ts" setup>
import { reactive, watch } from 'vue'
import { categoryInventorySchema, type CategoryInventoryRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  initialData?: { name: string, description?: string }
}>()

const emit = defineEmits<{ submit: [data: CategoryInventoryRequest], cancel: [] }>()

const state = reactive<CategoryInventoryRequest>({
  name: props.initialData?.name ?? '',
  description: props.initialData?.description ?? ''
})

watch(() => props.initialData, (d) => {
  if (d) {
    state.name = d.name
    state.description = d.description ?? ''
  }
}, { immediate: true })

const { errorOf, touch, touchAll, validate } = useKantusForm(categoryInventorySchema, state)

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
      label="Nombre de la categoría"
      icon="i-lucide-tag"
      placeholder="Ej. Carnes y aves"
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
        {{ props.initialData ? 'Guardar cambios' : 'Crear categoría' }}
      </button>
    </div>
  </form>
</template>
