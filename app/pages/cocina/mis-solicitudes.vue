<template>
  <UDashboardPanel id="mis-solicitudes">
    <template #header>
      <UDashboardNavbar title="Mis solicitudes" :ui="{ right: 'gap-2' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-col overflow-y-auto h-full px-4 py-4 gap-4">
        <div v-if="isPending" class="flex items-center justify-center gap-2 text-muted text-sm py-16">
          <UIcon name="i-lucide-loader-circle" class="w-4 h-4 animate-spin" />
          Cargando…
        </div>

        <div v-else-if="!requests?.length" class="flex flex-col items-center justify-center py-16 text-muted gap-2">
          <UIcon name="i-lucide-inbox" class="w-10 h-10 opacity-20" />
          <p class="text-sm">
            Aún no has enviado solicitudes.
          </p>
          <p class="text-xs">
            Propone cambios desde la página de Recetas.
          </p>
        </div>

        <div v-else class="flex flex-col gap-4">
          <div
            v-for="req in requests"
            :key="req.id"
            class="rounded-xl border bg-default overflow-hidden"
            :class="{
              'border-warning/40': req.status === 'PENDING',
              'border-success/30': req.status === 'APPROVED',
              'border-error/30': req.status === 'REJECTED'
            }"
          >
            <div class="flex items-start justify-between gap-3 px-4 py-3 border-b border-default/60">
              <div class="flex flex-col gap-0.5">
                <p class="text-xs font-bold uppercase tracking-wide text-primary">
                  Cambio de receta
                </p>
                <p class="text-base font-semibold text-highlighted">
                  {{ req.entityName ?? `Producto #${req.entityId}` }}
                </p>
                <p class="text-xs text-muted">
                  {{ formatDate(req.requestedAt) }}
                </p>
              </div>
              <span
                class="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold"
                :class="{
                  'bg-warning/10 text-warning': req.status === 'PENDING',
                  'bg-success/10 text-success': req.status === 'APPROVED',
                  'bg-error/10 text-error': req.status === 'REJECTED'
                }"
              >
                {{ statusLabel(req.status) }}
              </span>
            </div>

            <div class="px-4 pt-3 pb-3">
              <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-1">
                Tu justificación
              </p>
              <p class="text-sm text-default">
                {{ req.justification }}
              </p>
            </div>

            <div v-if="req.adminComment" class="px-4 pb-3 pt-0">
              <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-1">
                Respuesta del admin
              </p>
              <p class="text-sm text-default italic">
                {{ req.adminComment }}
              </p>
              <p class="text-xs text-muted mt-0.5">
                — {{ req.reviewedByName }} · {{ formatDate(req.reviewedAt) }}
              </p>
            </div>

            <div v-if="req.status === 'PENDING'" class="px-4 py-2 bg-warning/5 border-t border-warning/20">
              <p class="text-xs text-warning">
                En espera de revisión por el administrador.
              </p>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script lang="ts" setup>
import type { ServiceRequestStatus } from '~/types'

definePageMeta({ layout: 'cook' })

const { useFindMyRequests } = useServiceRequests()
const { data: requests, isPending } = useFindMyRequests()

function statusLabel(status: ServiceRequestStatus): string {
  const map: Record<ServiceRequestStatus, string> = {
    PENDING: 'Pendiente',
    APPROVED: 'Aprobada',
    REJECTED: 'Rechazada'
  }
  return map[status] ?? status
}

function formatDate(date: string | Date | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}
</script>
