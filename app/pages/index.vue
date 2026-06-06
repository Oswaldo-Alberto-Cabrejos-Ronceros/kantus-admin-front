<script setup lang="ts">
import { sub, format } from 'date-fns'
import { computed } from 'vue'
import type { Period, Range } from '~/types'

definePageMeta({ layout: 'admin' })

const range = shallowRef<Range>({
  start: sub(new Date(), { days: 14 }),
  end: new Date()
})
const period = ref<Period>('daily')

// ── Dashboard real ────────────────────────────────────────────────────────────
const { useSummary } = useDashboard()
const { data: summary, isPending: loadingSummary } = useSummary()

const startDateStr = computed(() => format(range.value.start, 'yyyy-MM-dd'))
const endDateStr   = computed(() => format(range.value.end,   'yyyy-MM-dd'))

const stats = computed(() => [
  {
    title: 'Ventas hoy',
    icon: 'i-lucide-wallet-minimal',
    value: summary.value?.ventasHoy ?? 0,
    prefix: 'S/ ',
    loading: loadingSummary.value
  },
  {
    title: 'Ventas semana',
    icon: 'i-lucide-trending-up',
    value: summary.value?.ventasSemana ?? 0,
    prefix: 'S/ ',
    loading: loadingSummary.value
  },
  {
    title: 'Pedidos hoy',
    icon: 'i-lucide-shopping-cart',
    value: summary.value?.pedidosHoy ?? 0,
    loading: loadingSummary.value
  },
  {
    title: summary.value?.cajaActiva ? `Caja: ${summary.value.cajaActiva}` : 'Sin caja abierta',
    icon: 'i-lucide-circle-dollar-sign',
    value: summary.value?.efectivoEnCaja ?? 0,
    prefix: 'S/ ',
    loading: loadingSummary.value
  },
])

// ── Top productos ─────────────────────────────────────────────────────────────
const { useGetTopProducts } = useProducts()
const { data: topProducts, isPending } = useGetTopProducts()

const { displayName, user } = useAuth()

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
})

const todayLabel = computed(() => new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long'
}).format(new Date()))

const topFive = computed(() => (topProducts.value ?? []).slice(0, 5))

function formatPEN(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>

<template>
  <UDashboardPanel id="inicio">
    <template #header>
      <UDashboardNavbar title="Inicio" :ui="{ right: 'gap-3' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>

      <UDashboardToolbar>
        <template #left>
          <HomeDateRangePicker v-model="range" class="-ms-1" />
          <HomePeriodSelect v-model="period" :range="range" />
        </template>
      </UDashboardToolbar>
    </template>

    <template #body>
      <div class="space-y-6 lg:space-y-7">
        <!-- ════════ HERO GREETING ════════ -->
        <section
          v-motion
          :initial="{ opacity: 0, y: 20 }"
          :enter="{ opacity: 1, y: 0, transition: { duration: 500 } }"
          class="relative overflow-hidden rounded-2xl border border-default/60 px-6 py-6 sm:px-8 sm:py-7"
          style="background:
            radial-gradient(circle at 12% 20%, rgba(245,158,11,0.22), transparent 55%),
            radial-gradient(circle at 90% 80%, rgba(124,29,29,0.20), transparent 55%),
            var(--ui-bg-elevated);"
        >
          <span class="absolute -top-10 -right-10 h-44 w-44 rounded-full bg-primary/25 blur-3xl pointer-events-none" />
          <span class="absolute -bottom-12 -left-8 h-40 w-40 rounded-full bg-rose-900/30 blur-3xl pointer-events-none" />

          <div class="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p class="text-[10px] font-semibold tracking-[0.25em] uppercase text-primary mb-2 flex items-center gap-2">
                <span class="inline-block h-1.5 w-1.5 rounded-full bg-primary animate-pulse-soft" />
                {{ todayLabel }}
              </p>
              <h1 class="text-2xl sm:text-3xl xl:text-4xl font-extrabold leading-tight">
                <span class="text-highlighted">{{ greeting }}, </span>
                <span class="text-ember-gradient">{{ user?.name || displayName }}</span>
              </h1>
              <p class="text-sm text-toned mt-1.5">
                Aquí tienes el pulso de tu cocina hoy. Que el horno no pare.
              </p>
            </div>

            <div class="flex items-center gap-2">
              <span class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/10 text-success ring-1 ring-success/25 text-xs font-semibold">
                <span class="relative flex h-1.5 w-1.5">
                  <span class="absolute inline-flex h-full w-full rounded-full bg-success/70 animate-ping" />
                  <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
                </span>
                Operación activa
              </span>
            </div>
          </div>
        </section>

        <!-- ════════ STATS ════════ -->
        <HomeStats :stats="stats" />

        <!-- ════════ BENTO: CHART (8/12) + TOP PRODUCTS (4/12) ════════ -->
        <section class="bento-grid">
          <div class="bento-hero">
            <HomeChart :period="period" :range="range" />
          </div>

          <aside class="bento-side">
            <div
              v-motion
              :initial="{ opacity: 0, y: 24 }"
              :visible-once="{ opacity: 1, y: 0, transition: { duration: 550, delay: 250 } }"
              class="kantus-top-panel relative h-full overflow-hidden rounded-2xl border border-default/60"
            >
              <span class="absolute -top-16 -right-12 h-44 w-44 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

              <div class="relative flex items-center justify-between gap-3 px-5 pt-5 pb-3 border-b border-default/40">
                <div>
                  <p class="text-[10px] font-semibold tracking-[0.22em] uppercase text-muted">
                    Top productos
                  </p>
                  <h3 class="text-base font-bold text-highlighted">
                    Más vendidos
                  </h3>
                </div>
                <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  <UIcon name="i-lucide-flame" class="h-4 w-4" />
                </span>
              </div>

              <div class="relative px-2 py-2 space-y-1">
                <template v-if="isPending">
                  <div
                    v-for="n in 5"
                    :key="`s-${n}`"
                    class="flex items-center gap-3 px-3 py-2.5 animate-pulse"
                  >
                    <span class="h-7 w-7 rounded-lg bg-default" />
                    <span class="flex-1 h-3 rounded bg-default" />
                    <span class="h-3 w-12 rounded bg-default" />
                  </div>
                </template>

                <template v-else-if="topFive.length">
                  <div
                    v-for="(p, idx) in topFive"
                    :key="p.id ?? p.productName"
                    v-motion
                    :initial="{ opacity: 0, x: 16 }"
                    :visible-once="{ opacity: 1, x: 0, transition: { duration: 350, delay: 350 + idx * 80 } }"
                    class="group relative flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-elevated/60 transition-colors"
                  >
                    <span
                      class="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold shrink-0"
                      :class="idx === 0
                        ? 'text-white shadow-md shadow-orange-900/30'
                        : idx === 1
                          ? 'text-white shadow-sm shadow-zinc-900/30'
                          : idx === 2
                            ? 'text-white shadow-sm shadow-amber-900/30'
                            : 'bg-elevated text-muted ring-1 ring-default'"
                      :style="idx === 0
                        ? 'background: linear-gradient(135deg, #fbbf24, #ea580c);'
                        : idx === 1
                          ? 'background: linear-gradient(135deg, #d1d5db, #6b7280);'
                          : idx === 2
                            ? 'background: linear-gradient(135deg, #d97706, #92400e);'
                            : ''"
                    >
                      {{ idx + 1 }}
                    </span>
                    <div class="flex-1 min-w-0">
                      <p class="text-sm font-semibold text-highlighted truncate">{{ p.productName }}</p>
                      <p class="text-[11px] text-muted">{{ p.quantity }} vendidos</p>
                    </div>
                    <span class="text-sm font-bold text-primary whitespace-nowrap">
                      {{ formatPEN(p.totalCollected) }}
                    </span>
                  </div>
                </template>

                <div v-else class="flex flex-col items-center justify-center py-12 text-muted gap-2">
                  <UIcon name="i-lucide-package-x" class="h-10 w-10 opacity-30" />
                  <p class="text-xs">Sin ventas aún</p>
                </div>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>

<style scoped>
.kantus-top-panel {
  background: var(--ui-bg);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  box-shadow:
    0 20px 50px -20px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}
:global(.dark) .kantus-top-panel {
  background: rgba(28, 22, 14, 0.55);
  box-shadow:
    0 28px 60px -20px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}
</style>
