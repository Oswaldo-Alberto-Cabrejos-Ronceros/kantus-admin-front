<template>
  <UDashboardPanel id="cajas">
    <template #header>
      <UDashboardNavbar title="Cajas" :ui="{ right: 'gap-3' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <!-- Desktop only: header button -->
          <UTooltip v-if="hasOpenCashbox" :text="`Caja activa: ${activeCashbox?.name}. Debes cerrarla antes de abrir otra.`">
            <UButton
              class="hidden sm:inline-flex"
              icon="i-lucide-unlock"
              color="primary"
              disabled
            >
              Abrir caja
            </UButton>
          </UTooltip>
          <UButton
            v-else
            class="hidden sm:inline-flex"
            icon="i-lucide-unlock"
            color="primary"
            @click="isWarningOpen = true"
          >
            Abrir caja
          </UButton>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="isLoading" class="flex justify-center items-center h-full">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
      </div>
      <template v-else>
        <UAlert
          v-if="hasOpenCashbox"
          icon="i-lucide-info"
          color="warning"
          variant="subtle"
          :title="`Caja activa: ${activeCashbox?.name}`"
          description="Ya hay una caja abierta. Debe cerrarse antes de abrir una nueva."
          class="mx-3 sm:mx-4 mt-3 sm:mt-4"
        />

        <div v-if="boxes.length" class="flex flex-col gap-6 p-3 sm:p-4 pb-24 sm:pb-6">
          <div v-for="group in boxesByDate" :key="group.date">
            <h3 class="mb-3 text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-muted capitalize flex items-center gap-2">
              <span class="h-1 w-6 rounded-full bg-primary" />
              {{ group.date }}
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              <CashboxCardCashBox v-for="box in group.items" :key="box.id" v-bind="box" />
            </div>
          </div>
        </div>
        <div v-else class="flex flex-col justify-center items-center h-full text-center text-muted gap-3 px-6 py-16">
          <div class="relative">
            <span class="absolute inset-0 rounded-full bg-primary/20 blur-2xl" />
            <UIcon name="i-lucide-wallet-cards" class="relative w-14 h-14 text-primary/60" />
          </div>
          <p class="text-base font-bold text-highlighted">
            No hay cajas registradas
          </p>
          <p class="text-sm text-muted max-w-xs">
            Abre la primera caja del día para empezar a registrar ventas.
          </p>
          <button
            v-motion
            :hovered="{ scale: 1.02 }"
            :tapped="{ scale: 0.97 }"
            type="button"
            class="kantus-btn-primary shimmer-on-hover mt-2"
            @click="isWarningOpen = true"
          >
            <UIcon name="i-lucide-unlock" class="h-4 w-4" />
            Abrir caja ahora
          </button>
        </div>
      </template>
    </template>
  </UDashboardPanel>

  <!-- Warning modal -->
  <UModal v-model:open="isWarningOpen" title="Recomendación">
    <template #body>
      <div class="flex flex-col gap-4">
        <div class="flex items-start gap-3 p-3 rounded-xl bg-warning/10 border border-warning/30">
          <UIcon name="i-lucide-triangle-alert" class="w-5 h-5 text-warning shrink-0 mt-0.5" />
          <div>
            <p class="text-sm font-bold text-warning">
              Usa el rol de Cajero
            </p>
            <p class="text-xs text-warning/90 mt-1">
              Las cajas deben ser abiertas por el cajero del turno. Abrir como Admin dificulta la auditoría.
            </p>
          </div>
        </div>
        <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" class="kantus-btn-ghost" @click="isWarningOpen = false">
            Cancelar
          </button>
          <button
            v-motion
            :tapped="{ scale: 0.97 }"
            type="button"
            class="kantus-btn-primary shimmer-on-hover"
            @click="confirmAdminOpen"
          >
            Continuar como Admin
          </button>
        </div>
      </div>
    </template>
  </UModal>

  <!-- Open cashbox modal -->
  <UModal v-model:open="isModalOpen" title="Abrir caja">
    <template #body>
      <CashboxFormOpenCashbox
        :loading="isSubmitting"
        :cashbox-name="generatedCashboxName"
        @submit="handleOpenCashbox"
        @cancel="isModalOpen = false"
      />
    </template>
  </UModal>

  <!-- Mobile FAB -->
  <KantusFab
    v-if="!hasOpenCashbox"
    icon="i-lucide-unlock"
    label="Abrir"
    aria-label="Abrir caja"
    @click="isWarningOpen = true"
  />
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import { useAuth } from '~/composables/auth'
import { useEmployees } from '~/composables/useEmployees'
import { useCashBoxManager } from '~/composables/useCashBoxManager'

definePageMeta({
  middleware: [
    (to) => {
      const { user } = useAuth()
      if (user.value?.role === 'CAJERO') {
        return navigateTo('/cajero/cajas')
      } else {
        to.meta.layout = 'admin'
      }
    }
  ]
})

const { user } = useAuth()
const userId = computed(() => Number(user.value?.id) || 0)

const { useFindEmployeeByUserId } = useEmployees()
const { data: employee } = useFindEmployeeByUserId(userId)
const employeeId = computed(() => Number(employee.value?.id) || undefined)

const generatedCashboxName = computed(() => {
  if (employee.value) return `Caja ${employee.value.name} ${employee.value.documentNumber}`
  if (user.value) return `Caja ${user.value.name} ${user.value.lastname}`
  return 'Caja'
})

const {
  boxes,
  activeCashbox,
  hasOpenCashbox,
  boxesByDate,
  isLoading,
  isModalOpen,
  isSubmitting,
  handleOpenCashbox
} = useCashBoxManager({
  cashboxName: () => generatedCashboxName.value,
  employeeId: () => employeeId.value
})

const isWarningOpen = ref(false)

function confirmAdminOpen() {
  isWarningOpen.value = false
  isModalOpen.value = true
}
</script>
