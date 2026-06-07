<template>
  <NuxtLink :to="`/cajas/${id}`" class="block">
    <div
      v-motion
      :initial="{ opacity: 0, y: 16, scale: 0.97 }"
      :visible-once="{ opacity: 1, y: 0, scale: 1, transition: { duration: 450, type: 'spring', stiffness: 180, damping: 18 } }"
      :hovered="{ y: -3 }"
      class="kantus-cashbox group relative overflow-hidden rounded-2xl border cursor-pointer"
      :class="status === 'ABIERTA'
        ? 'border-primary/35 hover:border-primary/55'
        : 'border-default/60 hover:border-default opacity-90'"
    >
      <!-- Ambient glow blob -->
      <span
        class="absolute -top-16 -right-12 h-44 w-44 rounded-full pointer-events-none blur-3xl transition-opacity duration-500"
        :class="status === 'ABIERTA'
          ? 'bg-primary/30 opacity-50 group-hover:opacity-80'
          : 'bg-default/20 opacity-30'"
      />
      <!-- Status strip -->
      <span
        class="absolute left-0 top-0 bottom-0 w-1"
        :class="status === 'ABIERTA'
          ? 'bg-gradient-to-b from-primary/80 to-primary/30'
          : 'bg-gradient-to-b from-default/40 to-default/10'"
      />

      <!-- Header -->
      <div class="relative px-5 pt-4 pb-3 border-b border-default/40">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-[10px] font-semibold tracking-[0.22em] uppercase text-muted mb-0.5">Caja</p>
            <h3 class="text-base font-extrabold text-highlighted truncate">{{ name }}</h3>
          </div>
          <span
            class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
            :class="status === 'ABIERTA'
              ? 'bg-success/10 text-success ring-1 ring-success/30'
              : 'bg-default text-muted ring-1 ring-default'"
          >
            <span v-if="status === 'ABIERTA'" class="relative flex h-1.5 w-1.5">
              <span class="absolute inline-flex h-full w-full rounded-full bg-success opacity-70 animate-ping" />
              <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            {{ status === 'ABIERTA' ? 'Abierta' : 'Cerrada' }}
          </span>
        </div>
      </div>

      <!-- ── CAJA ABIERTA ── -->
      <template v-if="status === 'ABIERTA'">
        <div class="relative px-5 py-4 flex flex-col gap-3">
          <!-- Hero: cash on hand -->
          <div
            class="relative overflow-hidden rounded-xl px-4 py-4 text-center"
            style="background: linear-gradient(135deg, rgba(245,158,11,0.10), rgba(234,88,12,0.06)); border: 1px solid rgba(245,158,11,0.20);"
          >
            <span class="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-primary/25 blur-2xl pointer-events-none" />
            <p class="relative text-3xl font-extrabold text-ember-gradient leading-none">
              <AnimatedCounter :value="currentBalance" prefix="S/ " :decimals="2" />
            </p>
            <p class="relative text-[10px] font-semibold tracking-[0.22em] uppercase text-muted mt-2 flex items-center justify-center gap-1.5">
              <UIcon name="i-lucide-wallet-2" class="h-3 w-3" />
              efectivo en cajón
            </p>
          </div>

          <!-- Sales breakdown -->
          <div class="rounded-xl border border-default/40 px-3 py-2.5 bg-elevated/30 space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">Ventas turno</span>
              <span class="text-sm font-bold text-highlighted">S/ {{ fmt(collectedSales) }}</span>
            </div>
            <div class="border-t border-default/40 pt-2 space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="flex items-center gap-1.5 text-muted">
                  <UIcon name="i-lucide-banknote" class="h-3 w-3" />
                  Efectivo
                </span>
                <span class="font-semibold text-default">S/ {{ fmt(efectivoCobrado) }}</span>
              </div>
              <div class="flex justify-between items-center text-xs">
                <span class="flex items-center gap-1.5 text-info">
                  <UIcon name="i-lucide-smartphone" class="h-3 w-3" />
                  Digital
                </span>
                <span class="font-semibold text-info">S/ {{ fmt(digitalBalance ?? 0) }}</span>
              </div>
            </div>
          </div>

          <!-- Opening -->
          <div class="flex justify-between text-[11px] text-muted">
            <span class="flex items-center gap-1">
              <UIcon name="i-lucide-arrow-up-right" class="h-3 w-3" />
              Abrió con
            </span>
            <span class="font-semibold">S/ {{ fmt(openingAmount) }}</span>
          </div>
        </div>
      </template>

      <!-- ── CAJA CERRADA ── -->
      <template v-else>
        <div class="relative px-5 py-4 flex flex-col gap-3">
          <!-- Total + breakdown -->
          <div class="rounded-xl border border-default/40 px-3 py-2.5 bg-elevated/30 space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">Total cobrado</span>
              <span class="text-sm font-bold text-highlighted">S/ {{ fmt(collectedSales) }}</span>
            </div>
            <div class="border-t border-default/40 pt-2 space-y-1">
              <div class="flex justify-between text-xs">
                <span class="flex items-center gap-1.5 text-muted">
                  <UIcon name="i-lucide-banknote" class="h-3 w-3" />
                  Efectivo
                </span>
                <span class="font-medium">S/ {{ fmt(efectivoCobrado) }}</span>
              </div>
              <div v-if="(digitalBalance ?? 0) > 0" class="flex justify-between text-xs text-info">
                <span class="flex items-center gap-1.5">
                  <UIcon name="i-lucide-smartphone" class="h-3 w-3" />
                  Digital
                </span>
                <span class="font-medium">S/ {{ fmt(digitalBalance) }}</span>
              </div>
            </div>
          </div>

          <!-- Closing match -->
          <div class="flex flex-col gap-1.5 text-xs">
            <div class="flex justify-between text-muted">
              <span>Esperado en caja</span>
              <span class="font-medium text-default">S/ {{ fmt(currentBalance) }}</span>
            </div>
            <template v-if="closingAmount != null">
              <div class="flex justify-between text-muted">
                <span>Contado al cierre</span>
                <span class="font-semibold text-highlighted">S/ {{ fmt(closingAmount) }}</span>
              </div>
              <div
                class="flex justify-between items-center rounded-lg px-2.5 py-1.5 font-semibold mt-0.5 ring-1"
                :class="diferencia === 0
                  ? 'bg-success/10 text-success ring-success/30'
                  : diferencia > 0
                    ? 'bg-info/10 text-info ring-info/30'
                    : 'bg-error/10 text-error ring-error/30'"
              >
                <span class="flex items-center gap-1.5">
                  <UIcon
                    :name="diferencia === 0
                      ? 'i-lucide-check-circle-2'
                      : diferencia > 0
                        ? 'i-lucide-trending-up'
                        : 'i-lucide-trending-down'"
                    class="h-3.5 w-3.5"
                  />
                  {{ diferencia === 0 ? 'Cuadre perfecto' : diferencia > 0 ? 'Sobrante' : 'Faltante' }}
                </span>
                <span class="tabular-nums">{{ diferencia > 0 ? '+' : diferencia < 0 ? '-' : '' }}S/ {{ fmt(Math.abs(diferencia)) }}</span>
              </div>
            </template>
            <p v-else class="italic text-muted">Sin conteo registrado al cierre</p>
          </div>
        </div>
      </template>

      <!-- Footer -->
      <div class="relative px-5 py-3 border-t border-default/40 bg-elevated/20">
        <div class="flex items-center justify-between text-[11px] text-muted">
          <template v-if="status === 'ABIERTA'">
            <span class="inline-flex items-center gap-1.5">
              <UIcon name="i-lucide-clock" class="h-3 w-3" />
              {{ fmtDate(openingTime) }}
            </span>
            <span class="inline-flex items-center gap-1 text-primary font-semibold">
              <UIcon name="i-lucide-arrow-right" class="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              Detalle
            </span>
          </template>
          <template v-else>
            <span class="inline-flex items-center gap-1.5">
              <UIcon name="i-lucide-clock" class="h-3 w-3" />
              {{ fmtDate(openingTime) }}
            </span>
            <span v-if="closingTime" class="inline-flex items-center gap-1.5">
              <UIcon name="i-lucide-arrow-right" class="h-3 w-3" />
              {{ fmtDate(closingTime) }}
            </span>
          </template>
        </div>
      </div>
    </div>
  </NuxtLink>
</template>

<script lang="ts" setup>
import type { CashBoxStatus } from '~/types'

const props = defineProps<{
  id: number | string
  name: string
  openingAmount: number
  currentBalance: number
  collectedSales: number
  closingAmount?: number
  digitalBalance?: number
  openingTime: string | Date
  closingTime?: string | Date
  status: CashBoxStatus
}>()

const efectivoCobrado = computed(() =>
  Math.max(0, props.collectedSales - (props.digitalBalance ?? 0))
)

const diferencia = computed(() => {
  if (props.closingAmount == null) return 0
  return props.closingAmount - props.currentBalance
})

function fmt(value?: number) {
  return new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value ?? 0)
}

function fmtDate(dateValue: string | Date) {
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(dateValue))
}
</script>

<style scoped>
.kantus-cashbox {
  background: var(--surface-glass);
  isolation: isolate;
  backdrop-filter: blur(10px) saturate(140%);
  -webkit-backdrop-filter: blur(10px) saturate(140%);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              box-shadow 0.35s cubic-bezier(0.22, 1, 0.36, 1),
              border-color 0.3s ease;
}
:global(.dark) .kantus-cashbox {
  background: rgba(28, 22, 14, 0.55);
}
.kantus-cashbox:hover {
  box-shadow:
    0 22px 50px -18px rgba(0, 0, 0, 0.18),
    0 0 28px -10px rgba(245, 158, 11, 0.30);
}
:global(.dark) .kantus-cashbox:hover {
  box-shadow:
    0 24px 60px -18px rgba(0, 0, 0, 0.60),
    0 0 32px -10px rgba(245, 158, 11, 0.38);
}
</style>
