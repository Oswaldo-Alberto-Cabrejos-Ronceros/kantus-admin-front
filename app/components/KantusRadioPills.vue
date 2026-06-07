<script setup lang="ts" generic="T extends string | number">
interface Option {
  label: string
  value: T
  icon?: string
}

const props = withDefaults(defineProps<{
  modelValue: T | undefined
  label?: string
  options: Option[]
  error?: string
  helper?: string
  disabled?: boolean
}>(), {
  label: '',
  error: '',
  helper: '',
  disabled: false
})

const emit = defineEmits<{
  'update:modelValue': [value: T]
}>()

function select(value: T) {
  if (props.disabled) return
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="w-full">
    <p v-if="label" class="text-[11px] font-bold tracking-[0.18em] uppercase text-muted mb-2 ml-1">
      {{ label }}
    </p>
    <div
      class="grid gap-2"
      :class="options.length === 2 ? 'grid-cols-2' : options.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'"
    >
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        v-motion
        :tapped="{ scale: 0.96 }"
        type="button"
        class="kantus-pill"
        :class="modelValue === opt.value && 'is-active'"
        :disabled="disabled"
        @click="select(opt.value)"
      >
        <span v-if="modelValue === opt.value" class="kantus-pill-blob" />
        <span class="relative z-10 flex items-center justify-center gap-1.5">
          <UIcon v-if="opt.icon" :name="opt.icon" class="h-4 w-4" />
          <span class="text-sm font-semibold">{{ opt.label }}</span>
        </span>
      </button>
    </div>
    <p v-if="error" class="text-[11px] text-error mt-1.5 ml-1 flex items-center gap-1">
      <UIcon name="i-lucide-alert-circle" class="h-3 w-3 shrink-0" />
      {{ error }}
    </p>
    <p v-else-if="helper" class="text-[11px] text-muted mt-1.5 ml-1">
      {{ helper }}
    </p>
  </div>
</template>

<style scoped>
.kantus-pill {
  position: relative;
  min-height: 48px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--surface-border);
  color: var(--ui-text-muted);
  isolation: isolate;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
  cursor: pointer;
  user-select: none;
}
:global(html:not(.dark)) .kantus-pill { background: rgba(255, 255, 255, 0.7); }
.kantus-pill:hover:not(:disabled):not(.is-active) {
  color: var(--ui-text);
  border-color: var(--surface-border-2);
}
.kantus-pill.is-active {
  color: #fff;
  border-color: transparent;
}
.kantus-pill:disabled { opacity: 0.5; cursor: not-allowed; }

.kantus-pill-blob {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--gradient-ember);
  box-shadow:
    0 6px 22px -6px rgba(245, 158, 11, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  z-index: 0;
}
</style>
