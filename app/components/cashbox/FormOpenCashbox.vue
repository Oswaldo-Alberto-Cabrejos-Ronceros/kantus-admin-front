<script lang="ts" setup>
import { reactive } from 'vue'
import { openCashboxAmountSchema, type OpenCashboxAmountRequest } from '~/utils/validations'

defineProps<{
  loading?: boolean
  cashboxName?: string
}>()

const emit = defineEmits<{
  (e: 'submit', data: OpenCashboxAmountRequest): void
  (e: 'cancel'): void
}>()

const state = reactive<OpenCashboxAmountRequest>({
  openingAmount: undefined as unknown as number
})

const { errorOf, touch, touchAll, validate } = useKantusForm(openCashboxAmountSchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <!-- Auto-generated name (read-only info) -->
    <div class="flex items-center gap-3 rounded-xl border border-default/40 bg-elevated/40 px-4 py-3">
      <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 shrink-0">
        <UIcon name="i-lucide-cash-register" class="h-5 w-5" />
      </span>
      <div class="min-w-0 flex-1">
        <span class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">Nombre de la caja</span>
        <p class="text-sm font-semibold text-highlighted truncate">
          {{ cashboxName }}
        </p>
      </div>
    </div>

    <KantusInput
      v-model="state.openingAmount"
      label="Monto de apertura (S/)"
      type="number"
      inputmode="decimal"
      icon="i-lucide-coins"
      :step="0.5"
      :min="10"
      placeholder="100.00"
      helper="Dinero inicial para dar vuelto. Mínimo S/ 10"
      required
      :error="errorOf('openingAmount')"
      @blur="touch('openingAmount')"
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
        <UIcon v-else name="i-lucide-unlock" class="h-4 w-4" />
        Abrir caja
      </button>
    </div>
  </form>
</template>
