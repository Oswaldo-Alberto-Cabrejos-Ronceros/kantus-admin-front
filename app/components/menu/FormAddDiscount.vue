<script lang="ts" setup>
import { reactive } from 'vue'
import { discountSchema, type DiscountRequest } from '~/utils/validations'

const props = defineProps<{
  productId: number
  productName: string
  loading?: boolean
}>()

const emit = defineEmits<{
  submit: [productId: number, data: DiscountRequest]
  cancel: []
}>()

const discountTypes = [
  { label: '%', value: 'porcentaje' as const, icon: 'i-lucide-percent' },
  { label: 'S/', value: 'precio' as const, icon: 'i-lucide-banknote' }
]

const state = reactive<DiscountRequest>({
  tipo: 'porcentaje',
  cantidad: undefined as unknown as number
})

const { errorOf, touch, touchAll, validate } = useKantusForm(discountSchema, state)

function onSubmit() {
  touchAll()
  if (!validate()) return
  emit('submit', props.productId, { ...state })
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <!-- Context -->
    <div class="rounded-xl border border-default/40 bg-elevated/30 px-4 py-3 flex items-start gap-3">
      <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20 shrink-0">
        <UIcon name="i-lucide-flame" class="h-4 w-4" />
      </span>
      <div class="min-w-0">
        <p class="text-[10px] font-bold tracking-[0.18em] uppercase text-muted">
          Oferta para
        </p>
        <p class="text-sm font-semibold text-highlighted truncate">
          {{ productName }}
        </p>
      </div>
    </div>

    <KantusRadioPills
      v-model="state.tipo"
      label="Tipo de descuento"
      :options="discountTypes"
      :error="errorOf('tipo')"
    />

    <KantusInput
      v-model="state.cantidad"
      :label="state.tipo === 'porcentaje' ? 'Porcentaje (%)' : 'Monto (S/)'"
      type="number"
      inputmode="decimal"
      :icon="state.tipo === 'porcentaje' ? 'i-lucide-percent' : 'i-lucide-circle-dollar-sign'"
      :step="state.tipo === 'porcentaje' ? 1 : 0.5"
      :min="0"
      :max="state.tipo === 'porcentaje' ? 100 : undefined"
      placeholder="0"
      required
      :error="errorOf('cantidad')"
      @blur="touch('cantidad')"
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
        <UIcon v-else name="i-lucide-zap" class="h-4 w-4" />
        Aplicar oferta
      </button>
    </div>
  </form>
</template>
