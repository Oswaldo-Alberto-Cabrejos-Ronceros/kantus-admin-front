<script lang="ts" setup>
import { reactive, watch } from 'vue'
import { employeeWithUserSchema } from '~/utils/validations'
import type { EmployeeWithUserRequest } from '~/utils/validations'

defineProps<{ loading?: boolean }>()

const emit = defineEmits<{
  (e: 'submit', data: EmployeeWithUserRequest): void
  (e: 'cancel'): void
}>()

const documentTypeOptions = [
  { label: 'DNI', value: 'DNI' as const },
  { label: 'CE', value: 'CE' as const }
]

const contractTypeOptions = [
  { label: 'Tiempo completo', value: 'FULL_TIME' as const },
  { label: 'Medio tiempo', value: 'PART_TIME' as const },
  { label: 'Por contrato', value: 'CONTRACT' as const }
]

const roleOptions = [
  { label: 'Administrador', value: 'ADMIN' as const },
  { label: 'Mozo', value: 'MOZO' as const },
  { label: 'Cajero', value: 'CAJERO' as const },
  { label: 'Cocinero', value: 'COCINERO' as const },
  { label: 'Repartidor', value: 'DELIVERY' as const }
]

interface FormState {
  name: string
  lastname: string
  documentType: 'DNI' | 'CE'
  documentNumber: string
  position: 'Administrative' | 'Chef' | 'Waiter' | 'Cashier' | 'Delivery'
  contractType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT'
  weeklyHours: number
  hourlyWage: number
  user: {
    email: string
    password: string
    role: 'ADMIN' | 'MOZO' | 'CAJERO' | 'COCINERO' | 'DELIVERY'
  }
}

const state = reactive<FormState>({
  name: '',
  lastname: '',
  documentType: 'DNI',
  documentNumber: '',
  position: 'Waiter',
  contractType: 'FULL_TIME',
  weeklyHours: 40,
  hourlyWage: undefined as unknown as number,
  user: {
    email: '',
    password: '',
    role: 'MOZO'
  }
})

watch(() => state.user.role, (newRole) => {
  const roleToPosition: Record<string, FormState['position']> = {
    ADMIN: 'Administrative',
    MOZO: 'Waiter',
    CAJERO: 'Cashier',
    COCINERO: 'Chef',
    DELIVERY: 'Delivery'
  }
  state.position = roleToPosition[newRole] || 'Waiter'
}, { immediate: true })

const { errorOf, touch, touchAll, validate } = useKantusForm(employeeWithUserSchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', JSON.parse(JSON.stringify(state)))
}
</script>

<template>
  <form class="flex flex-col gap-5" @submit.prevent="onSubmit">
    <!-- Personal -->
    <section class="flex flex-col gap-3">
      <p class="kantus-section-label">
        Datos personales
      </p>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <KantusInput
          v-model="state.name"
          label="Nombres"
          icon="i-lucide-user"
          autocomplete="given-name"
          required
          :error="errorOf('name')"
          @blur="touch('name')"
        />
        <KantusInput
          v-model="state.lastname"
          label="Apellidos"
          icon="i-lucide-users"
          autocomplete="family-name"
          required
          :error="errorOf('lastname')"
          @blur="touch('lastname')"
        />
      </div>

      <div class="grid grid-cols-3 gap-3">
        <KantusSelect
          v-model="state.documentType"
          label="Tipo"
          :options="documentTypeOptions"
          required
          :error="errorOf('documentType')"
          @blur="touch('documentType')"
        />
        <div class="col-span-2">
          <KantusInput
            v-model="state.documentNumber"
            label="N° documento"
            icon="i-lucide-id-card"
            type="text"
            inputmode="numeric"
            :maxlength="10"
            required
            :error="errorOf('documentNumber')"
            @blur="touch('documentNumber')"
          />
        </div>
      </div>
    </section>

    <!-- Contract -->
    <section class="flex flex-col gap-3">
      <p class="kantus-section-label">
        Contrato
      </p>

      <KantusSelect
        v-model="state.contractType"
        label="Tipo de contrato"
        icon="i-lucide-file-text"
        :options="contractTypeOptions"
        required
        :error="errorOf('contractType')"
        @blur="touch('contractType')"
      />

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <KantusInput
          v-model="state.weeklyHours"
          label="Horas semanales"
          type="number"
          inputmode="numeric"
          icon="i-lucide-clock"
          :step="1"
          :min="1"
          placeholder="40"
          required
          :error="errorOf('weeklyHours')"
          @blur="touch('weeklyHours')"
        />
        <KantusInput
          v-model="state.hourlyWage"
          label="S/ por hora"
          type="number"
          inputmode="decimal"
          icon="i-lucide-circle-dollar-sign"
          :step="0.5"
          :min="0"
          placeholder="15"
          required
          :error="errorOf('hourlyWage')"
          @blur="touch('hourlyWage')"
        />
      </div>
    </section>

    <!-- System user -->
    <section class="flex flex-col gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4">
      <p class="kantus-section-label" style="color: rgba(245,158,11,0.9);">
        <UIcon name="i-lucide-shield-check" class="h-3.5 w-3.5" style="color: rgba(245,158,11,0.9);" />
        Usuario del sistema
      </p>

      <KantusSelect
        v-model="state.user.role"
        label="Rol del sistema"
        icon="i-lucide-shield"
        :options="roleOptions"
        required
        :error="errorOf('user.role')"
        @blur="touch('user.role')"
      />

      <KantusInput
        v-model="state.user.email"
        label="Correo electrónico"
        type="email"
        icon="i-lucide-mail"
        autocomplete="email"
        placeholder="correo@restaurante.com"
        required
        :error="errorOf('user.email')"
        @blur="touch('user.email')"
      />

      <KantusInput
        v-model="state.user.password"
        label="Contraseña de acceso"
        type="password"
        icon="i-lucide-key-round"
        autocomplete="new-password"
        helper="Mínimo 6 caracteres"
        required
        :error="errorOf('user.password')"
        @blur="touch('user.password')"
      />
    </section>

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
        Guardar empleado
      </button>
    </div>
  </form>
</template>
