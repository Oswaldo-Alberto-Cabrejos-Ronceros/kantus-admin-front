<script lang="ts" setup>
import { reactive } from 'vue'
import { assignUserSchema, type AssignUserRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  employeeName: string
  employeeId: number | string
}>()

const emit = defineEmits<{ submit: [data: AssignUserRequest], cancel: [] }>()

const roleOptions = [
  { label: 'Mozo', value: 2 },
  { label: 'Cajero', value: 3 },
  { label: 'Cocinero', value: 4 },
  { label: 'Delivery', value: 5 },
  { label: 'Admin', value: 1 }
]

const state = reactive<AssignUserRequest>({
  username: '',
  password: '',
  roleId: 2,
  employeeId: Number(props.employeeId),
  status: true
})

const { errorOf, touch, touchAll, validate } = useKantusForm(assignUserSchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state, employeeId: Number(props.employeeId) })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <!-- Context -->
    <div class="rounded-xl border border-default/40 bg-elevated/30 px-4 py-3 flex items-start gap-3">
      <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20 shrink-0">
        <UIcon name="i-lucide-user-plus" class="h-4 w-4" />
      </span>
      <div class="min-w-0">
        <p class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">
          Asignar usuario a
        </p>
        <p class="text-sm font-semibold text-highlighted truncate">
          {{ employeeName }}
        </p>
      </div>
    </div>

    <KantusInput
      v-model="state.username"
      label="Username / Email"
      icon="i-lucide-at-sign"
      autocomplete="username"
      placeholder="ej. juan.perez"
      required
      :error="errorOf('username')"
      @blur="touch('username')"
    />

    <KantusInput
      v-model="state.password"
      label="Contraseña"
      type="password"
      icon="i-lucide-key-round"
      autocomplete="new-password"
      helper="Mínimo 6 caracteres"
      required
      :error="errorOf('password')"
      @blur="touch('password')"
    />

    <KantusSelect
      v-model="state.roleId"
      label="Rol del sistema"
      icon="i-lucide-shield"
      :options="roleOptions"
      required
      :error="errorOf('roleId')"
      @blur="touch('roleId')"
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
        <UIcon v-else name="i-lucide-user-plus" class="h-4 w-4" />
        Asignar usuario
      </button>
    </div>
  </form>
</template>
