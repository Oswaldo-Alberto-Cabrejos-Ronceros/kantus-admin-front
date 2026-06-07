<script lang="ts" setup>
import { reactive, watch } from 'vue'
import { supplierSchema, type SupplierRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  initialData?: SupplierRequest
}>()

const emit = defineEmits<{ submit: [data: SupplierRequest], cancel: [] }>()

const state = reactive<SupplierRequest>({
  nombre: props.initialData?.nombre ?? '',
  ruc: props.initialData?.ruc ?? '',
  contacto: props.initialData?.contacto ?? '',
  email: props.initialData?.email ?? '',
  telefono: props.initialData?.telefono ?? ''
})

watch(() => props.initialData, (d) => {
  if (d) {
    state.nombre = d.nombre
    state.ruc = d.ruc
    state.contacto = d.contacto
    state.email = d.email
    state.telefono = d.telefono
  }
}, { immediate: true })

const { errorOf, touch, touchAll, validate } = useKantusForm(supplierSchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <KantusInput
      v-model="state.nombre"
      label="Razón social / Nombre"
      icon="i-lucide-building-2"
      placeholder="Ej. Avícola San Fernando"
      required
      :error="errorOf('nombre')"
      @blur="touch('nombre')"
    />

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <KantusInput
        v-model="state.ruc"
        label="RUC"
        icon="i-lucide-id-card"
        inputmode="numeric"
        :maxlength="11"
        placeholder="20XXXXXXXXX"
        required
        :error="errorOf('ruc')"
        @blur="touch('ruc')"
      />
      <KantusInput
        v-model="state.contacto"
        label="Contacto"
        icon="i-lucide-user-round"
        placeholder="Nombre del contacto"
        required
        :error="errorOf('contacto')"
        @blur="touch('contacto')"
      />
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <KantusInput
        v-model="state.email"
        label="Email"
        type="email"
        icon="i-lucide-mail"
        autocomplete="email"
        placeholder="correo@proveedor.com"
        required
        :error="errorOf('email')"
        @blur="touch('email')"
      />
      <KantusInput
        v-model="state.telefono"
        label="Teléfono"
        type="tel"
        icon="i-lucide-phone"
        autocomplete="tel"
        placeholder="01-XXXXXXX"
        required
        :error="errorOf('telefono')"
        @blur="touch('telefono')"
      />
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
        {{ props.initialData ? 'Guardar cambios' : 'Crear proveedor' }}
      </button>
    </div>
  </form>
</template>
