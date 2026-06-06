<script lang="ts" setup>
import { reactive, computed } from 'vue'
import { closeCashboxSchema, type CloseCashboxRequest } from '~/utils/validations'

const props = defineProps<{
  loading?: boolean
  openingAmount?: number
  collectedSales?: number
  currentBalance?: number
  totalEgresos?: number
}>()

const emit = defineEmits<{ (e: 'submit', data: CloseCashboxRequest): void; (e: 'cancel'): void }>()

const state = reactive<CloseCashboxRequest>({
  closingAmount: undefined as unknown as number
})

const { errorOf, touch, touchAll, validate } = useKantusForm(closeCashboxSchema, state)

const diferencia = computed(() => {
  if (state.closingAmount == null) return 0
  return state.closingAmount - (props.currentBalance ?? 0)
})

function fmt(value?: number) {
  return (value ?? 0).toFixed(2)
}

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <!-- System summary -->
    <div class="rounded-xl border border-default/40 bg-elevated/40 p-4 flex flex-col gap-2 text-sm">
      <p class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted mb-1">
        Resumen del sistema
      </p>
      <div class="flex justify-between">
        <span class="text-muted">Apertura</span>
        <span class="font-semibold">S/ {{ fmt(openingAmount) }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-muted">Ventas cobradas</span>
        <span class="font-semibold text-success">+ S/ {{ fmt(collectedSales) }}</span>
      </div>
      <div class="flex justify-between">
        <span class="text-muted">Vueltos entregados</span>
        <span class="font-semibold text-error">− S/ {{ fmt(totalEgresos) }}</span>
      </div>
      <div class="flex justify-between border-t border-default/40 pt-2 mt-1">
        <span class="font-semibold text-highlighted">Saldo esperado</span>
        <span class="text-lg font-extrabold text-ember-gradient">S/ {{ fmt(currentBalance) }}</span>
      </div>
    </div>

    <KantusInput
      v-model="state.closingAmount"
      label="Efectivo contado físicamente (S/)"
      type="number"
      inputmode="decimal"
      icon="i-lucide-coins"
      :step="0.5"
      :min="0"
      :placeholder="`Sistema espera: S/ ${fmt(currentBalance)}`"
      required
      :error="errorOf('closingAmount')"
      @blur="touch('closingAmount')"
    />

    <!-- Real-time difference -->
    <Transition
      enter-active-class="transition-all duration-300"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
    >
      <div
        v-if="state.closingAmount !== undefined && state.closingAmount !== null"
        :class="[
          'rounded-xl px-4 py-3 flex justify-between items-center text-sm font-semibold ring-1',
          diferencia === 0
            ? 'bg-success/10 ring-success/30 text-success'
            : diferencia > 0
              ? 'bg-info/10 ring-info/30 text-info'
              : 'bg-error/10 ring-error/30 text-error'
        ]"
      >
        <span class="flex items-center gap-2">
          <UIcon
            :name="diferencia === 0
              ? 'i-lucide-check-circle-2'
              : diferencia > 0
                ? 'i-lucide-trending-up'
                : 'i-lucide-trending-down'"
            class="h-4 w-4"
          />
          {{ diferencia === 0 ? 'Cuadre perfecto' : diferencia > 0 ? 'Sobrante' : 'Faltante' }}
        </span>
        <span class="text-base font-extrabold tabular-nums">
          {{ diferencia >= 0 ? '+' : '' }}S/ {{ fmt(Math.abs(diferencia)) }}
        </span>
      </div>
    </Transition>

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
        <UIcon v-else name="i-lucide-lock" class="h-4 w-4" />
        Cerrar caja
      </button>
    </div>
  </form>
</template>
