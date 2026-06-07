<template>
  <UDashboardPanel id="solicitudes">
    <template #header>
      <UDashboardNavbar title="Solicitudes de servicio" :ui="{ right: 'gap-2' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <!-- Filtro de estado -->
          <div class="flex gap-1.5">
            <button
              v-for="opt in statusFilters"
              :key="opt.value"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors"
              :class="statusFilter === opt.value
                ? 'bg-primary/15 text-primary border-primary/30'
                : 'border-default text-muted hover:bg-elevated'"
              @click="statusFilter = opt.value"
            >
              {{ opt.label }}
              <span v-if="opt.value === 'PENDING' && pendingCount > 0" class="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full bg-warning text-white text-[10px] font-bold">{{ pendingCount }}</span>
            </button>
          </div>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-col overflow-y-auto h-full px-4 py-4 gap-4">
        <!-- Loading -->
        <div v-if="isPending" class="flex items-center justify-center gap-2 text-muted text-sm py-16">
          <UIcon name="i-lucide-loader-circle" class="w-4 h-4 animate-spin" />
          Cargando…
        </div>

        <!-- Vacío -->
        <div v-else-if="!filtered.length" class="flex flex-col items-center justify-center py-16 text-muted gap-2">
          <UIcon name="i-lucide-inbox" class="w-10 h-10 opacity-20" />
          <p class="text-sm">
            No hay solicitudes {{ statusFilter !== 'ALL' ? statusFilterLabel(statusFilter) : '' }}
          </p>
        </div>

        <!-- Cards de solicitudes -->
        <div v-else class="flex flex-col gap-4">
          <div
            v-for="req in filtered"
            :key="req.id"
            class="rounded-xl border bg-default overflow-hidden transition-colors"
            :class="{
              'border-warning/40': req.status === 'PENDING',
              'border-success/30': req.status === 'APPROVED',
              'border-error/30': req.status === 'REJECTED'
            }"
          >
            <!-- Header de la card -->
            <div class="flex items-start justify-between gap-3 px-4 py-3 border-b border-default/60">
              <div class="flex flex-col gap-0.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold uppercase tracking-wide" :class="typeColor(req.type)">
                    {{ typeLabel(req.type) }}
                  </span>
                  <span class="text-muted text-xs">·</span>
                  <span class="text-xs text-muted">{{ formatDate(req.requestedAt) }}</span>
                </div>
                <p class="text-base font-semibold text-highlighted">
                  {{ req.entityName ?? `ID ${req.entityId}` }}
                </p>
                <p class="text-xs text-muted">
                  Solicitado por <span class="font-medium text-default">{{ req.requestedByName }}</span>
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

            <!-- Justificación -->
            <div class="px-4 pt-3 pb-2">
              <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-1">
                Justificación
              </p>
              <p class="text-sm text-default">
                {{ req.justification }}
              </p>
            </div>

            <!-- Payload para RECIPE_CHANGE -->
            <div v-if="req.type === 'RECIPE_CHANGE' && req.payload" class="px-4 pb-3">
              <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-2">
                Receta propuesta
              </p>
              <div class="rounded-lg border border-default bg-elevated/30 overflow-hidden">
                <div class="grid grid-cols-2 gap-x-4 px-3 py-1.5 text-xs font-medium text-muted border-b border-default/60">
                  <span>Ingrediente</span>
                  <span>Cantidad</span>
                </div>
                <div
                  v-for="(item, i) in parsePayload(req.payload)"
                  :key="i"
                  class="grid grid-cols-2 gap-x-4 px-3 py-1.5 text-sm border-b border-default/40 last:border-0"
                >
                  <span class="text-default font-medium">{{ getIngredientLabel(item.ingredientId) }}</span>
                  <span class="text-muted">{{ item.quantity }} {{ getIngredientUnit(item.ingredientId) }}</span>
                </div>
                <div v-if="!parsePayload(req.payload).length" class="px-3 py-2 text-xs text-muted italic">
                  Receta vacía (eliminar todos los ingredientes)
                </div>
              </div>
            </div>

            <!-- Comentario admin si ya fue revisado -->
            <div v-if="req.adminComment" class="px-4 pb-3">
              <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-1">
                Comentario del admin
              </p>
              <p class="text-sm text-default italic">
                {{ req.adminComment }}
              </p>
              <p class="text-xs text-muted mt-0.5">
                — {{ req.reviewedByName }} · {{ formatDate(req.reviewedAt) }}
              </p>
            </div>

            <!-- Acciones (solo si PENDING) -->
            <div v-if="req.status === 'PENDING'" class="flex items-center justify-end gap-2 px-4 py-3 bg-elevated/20 border-t border-default/60">
              <!-- Input de comentario -->
              <input
                v-model="commentMap[req.id]"
                type="text"
                placeholder="Comentario (opcional)…"
                class="flex-1 h-8 rounded-lg border border-default bg-default px-2.5 text-xs text-default focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
              <UButton
                size="xs"
                color="error"
                variant="soft"
                icon="i-lucide-x"
                :loading="rejectingId === req.id"
                @click="reject(req.id)"
              >
                Rechazar
              </UButton>
              <UButton
                size="xs"
                color="success"
                icon="i-lucide-check"
                :loading="approvingId === req.id"
                @click="approve(req.id)"
              >
                Aprobar
              </UButton>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import type { ServiceRequestStatus, ServiceRequestType, RecipeChangePayloadItem } from '~/types'

definePageMeta({ layout: 'admin' })

const toast = useToast()

const { useFindAllRequests, useApproveRequest, useRejectRequest } = useServiceRequests()
const { useFindAllProductsInventory } = useInventory()

const { data: allRequests, isPending } = useFindAllRequests()
const { data: ingredients } = useFindAllProductsInventory()

const approveMutation = useApproveRequest()
const rejectMutation = useRejectRequest()

// ── Filtros ───────────────────────────────────────────────────────────────────
type FilterValue = 'ALL' | ServiceRequestStatus

const statusFilters: { value: FilterValue, label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'APPROVED', label: 'Aprobadas' },
  { value: 'REJECTED', label: 'Rechazadas' }
]

const statusFilter = ref<FilterValue>('PENDING')

const pendingCount = computed(() =>
  (allRequests.value ?? []).filter(r => r.status === 'PENDING').length
)

const filtered = computed(() => {
  const list = allRequests.value ?? []
  return statusFilter.value === 'ALL' ? list : list.filter(r => r.status === statusFilter.value)
})

// ── Acciones ──────────────────────────────────────────────────────────────────
const commentMap = ref<Record<number, string>>({})
const approvingId = ref<number | null>(null)
const rejectingId = ref<number | null>(null)

async function approve(id: number) {
  approvingId.value = id
  try {
    await approveMutation.mutateAsync({ id, adminComment: commentMap.value[id] })
    toast.add({ title: 'Solicitud aprobada y cambio aplicado', color: 'success' })
  } catch {
    toast.add({ title: 'Error al aprobar la solicitud', color: 'error' })
  } finally {
    approvingId.value = null
  }
}

async function reject(id: number) {
  rejectingId.value = id
  try {
    await rejectMutation.mutateAsync({ id, adminComment: commentMap.value[id] })
    toast.add({ title: 'Solicitud rechazada', color: 'warning' })
  } catch {
    toast.add({ title: 'Error al rechazar la solicitud', color: 'error' })
  } finally {
    rejectingId.value = null
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function typeLabel(type: ServiceRequestType): string {
  const map: Record<ServiceRequestType, string> = {
    RECIPE_CHANGE: 'Cambio de receta',
    RESTOCK_REQUEST: 'Reposición de inventario',
    SPECIAL_DISCOUNT: 'Descuento especial',
    PRICE_ADJUSTMENT: 'Ajuste de precio'
  }
  return map[type] ?? type
}

function typeColor(type: ServiceRequestType): string {
  const map: Record<ServiceRequestType, string> = {
    RECIPE_CHANGE: 'text-primary',
    RESTOCK_REQUEST: 'text-info',
    SPECIAL_DISCOUNT: 'text-purple-500',
    PRICE_ADJUSTMENT: 'text-orange-500'
  }
  return map[type] ?? 'text-muted'
}

function statusLabel(status: ServiceRequestStatus): string {
  const map: Record<ServiceRequestStatus, string> = {
    PENDING: 'Pendiente',
    APPROVED: 'Aprobada',
    REJECTED: 'Rechazada'
  }
  return map[status] ?? status
}

function statusFilterLabel(value: FilterValue): string {
  return statusFilters.find(f => f.value === value)?.label.toLowerCase() ?? ''
}

function formatDate(date: string | Date | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleString('es-PE', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function parsePayload(payload: string): RecipeChangePayloadItem[] {
  try {
    return JSON.parse(payload)
  } catch {
    return []
  }
}

function getIngredientLabel(ingredientId: number): string {
  return ingredients.value?.find(i => i.id === ingredientId)?.name ?? `#${ingredientId}`
}

function getIngredientUnit(ingredientId: number): string {
  return ingredients.value?.find(i => i.id === ingredientId)?.unitary ?? ''
}
</script>
