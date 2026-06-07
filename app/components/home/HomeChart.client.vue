<script setup lang="ts">
import { format, parseISO } from 'date-fns'
import { VisXYContainer, VisLine, VisAxis, VisArea, VisCrosshair, VisTooltip } from '@unovis/vue'
import type { Period, Range } from '~/types'

const cardRef = useTemplateRef<HTMLElement | null>('cardRef')

const props = defineProps<{
  period: Period
  range: Range
}>()

type DataRecord = {
  date: Date
  amount: number
}

const { width } = useElementSize(cardRef)

// ── Datos reales del API ──────────────────────────────────────────────────────
const { useChart } = useDashboard()

const startStr = computed(() => format(props.range.start, 'yyyy-MM-dd'))
const endStr = computed(() => format(props.range.end, 'yyyy-MM-dd'))

const { data: chartPoints, isPending: chartLoading } = useChart(startStr, endStr)

const data = computed<DataRecord[]>(() => {
  if (!chartPoints.value?.length) return []
  return chartPoints.value.map(p => ({
    date: parseISO(p.date),
    amount: p.total
  }))
})

const x = (_: DataRecord, i: number) => i
const y = (d: DataRecord) => d.amount

const total = computed(() => data.value.reduce((acc, { amount }) => acc + amount, 0))

const formatDateLabel = (date: Date): string =>
  props.period === 'monthly'
    ? format(date, 'MMM yyyy')
    : format(date, 'd MMM')

const formatNumber = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN', maximumFractionDigits: 0 }).format

const xTicks = (i: number) => {
  if (!data.value[i] || (i !== 0 && i !== data.value.length - 1 && i % Math.max(1, Math.floor(data.value.length / 6)) !== 0)) return ''
  return formatDateLabel(data.value[i].date)
}

const template = (d: DataRecord) => `${formatDateLabel(d.date)}: ${formatNumber(d.amount)}`
</script>

<template>
  <div
    ref="cardRef"
    v-motion
    :initial="{ opacity: 0, y: 24 }"
    :visible-once="{ opacity: 1, y: 0, transition: { duration: 550, delay: 200 } }"
    class="kantus-chart relative overflow-hidden rounded-2xl border border-default/60"
  >
    <!-- Decorative ambient gradient -->
    <span class="absolute inset-0 pointer-events-none gradient-ember-soft opacity-60" />
    <span class="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

    <!-- Header -->
    <div class="relative flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-default/40">
      <div>
        <p class="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-muted mb-2">
          <span class="inline-block h-1.5 w-1.5 rounded-full bg-primary status-dot bg-primary/70" />
          Ventas del periodo
        </p>
        <p class="text-4xl font-extrabold leading-none">
          <span class="text-ember-gradient">
            <AnimatedCounter
              :value="total"
              prefix="S/ "
              :decimals="0"
            />
          </span>
        </p>
      </div>

      <div class="hidden sm:flex flex-col items-end gap-1">
        <span class="text-[10px] font-medium tracking-widest uppercase text-dimmed">Periodo</span>
        <span class="text-xs font-semibold text-toned capitalize">
          {{ props.period === 'daily' ? 'Diario' : props.period === 'weekly' ? 'Semanal' : 'Mensual' }}
        </span>
      </div>
    </div>

    <!-- Chart -->
    <div class="relative px-2 pb-4 pt-2">
      <!-- Loading -->
      <div v-if="chartLoading" class="h-80 sm:h-96 flex items-center justify-center gap-2 text-muted text-sm">
        <UIcon name="i-lucide-loader-circle" class="w-5 h-5 animate-spin" />
        Cargando datos…
      </div>
      <!-- Sin ventas -->
      <div v-else-if="!data.length" class="h-80 sm:h-96 flex flex-col items-center justify-center gap-2 text-muted">
        <UIcon name="i-lucide-chart-no-axes-column" class="w-10 h-10 opacity-25" />
        <p class="text-sm">
          Sin ventas en este período
        </p>
      </div>
      <VisXYContainer
        v-else
        :data="data"
        :padding="{ top: 40 }"
        class="h-80 sm:h-96"
        :width="width"
      >
        <VisArea
          :x="x"
          :y="y"
          color="var(--ui-primary)"
          :opacity="0.18"
        />
        <VisLine
          :x="x"
          :y="y"
          color="var(--ui-primary)"
        />

        <VisAxis
          type="x"
          :x="x"
          :tick-format="xTicks"
        />

        <VisCrosshair
          color="var(--ui-primary)"
          :template="template"
        />

        <VisTooltip />
      </VisXYContainer>
    </div>
  </div>
</template>

<style scoped>
.kantus-chart {
  background: var(--ui-bg);
  backdrop-filter: blur(14px) saturate(140%);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  box-shadow:
    0 20px 50px -20px rgba(0, 0, 0, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}
:global(.dark) .kantus-chart {
  background: rgba(28, 22, 14, 0.55);
  box-shadow:
    0 28px 60px -20px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.unovis-xy-container {
  --vis-crosshair-line-stroke-color: var(--ui-primary);
  --vis-crosshair-circle-stroke-color: var(--ui-bg);

  --vis-axis-grid-color: var(--ui-border);
  --vis-axis-tick-color: var(--ui-border);
  --vis-axis-tick-label-color: var(--ui-text-dimmed);

  --vis-tooltip-background-color: var(--ui-bg);
  --vis-tooltip-border-color: var(--ui-border);
  --vis-tooltip-text-color: var(--ui-text-highlighted);
}
</style>
