<script setup lang="ts">
type InputType = 'text' | 'email' | 'password' | 'tel' | 'number' | 'url' | 'search' | 'date'

const props = withDefaults(defineProps<{
  modelValue: string | number | undefined
  label: string
  type?: InputType
  icon?: string
  placeholder?: string
  autocomplete?: string
  inputmode?: 'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'url' | 'search'
  min?: number | string
  max?: number | string
  step?: number | string
  maxlength?: number
  error?: string
  disabled?: boolean
  required?: boolean
  helper?: string
  id?: string
}>(), {
  type: 'text',
  icon: '',
  placeholder: '',
  autocomplete: '',
  inputmode: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  maxlength: undefined,
  error: '',
  disabled: false,
  required: false,
  helper: '',
  id: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number | undefined]
  'blur': [e: FocusEvent]
  'focus': [e: FocusEvent]
}>()

const showPassword = ref(false)
const inputId = computed(() => props.id || `kantus-input-${Math.random().toString(36).slice(2, 8)}`)

const isShaking = ref(false)
let shakeTimer: ReturnType<typeof setTimeout> | null = null

watch(() => props.error, (newErr, oldErr) => {
  if (newErr && !oldErr) {
    isShaking.value = false
    nextTick(() => { isShaking.value = true })
    if (shakeTimer) clearTimeout(shakeTimer)
    shakeTimer = setTimeout(() => { isShaking.value = false }, 460)
  }
})

onUnmounted(() => { if (shakeTimer) clearTimeout(shakeTimer) })

const effectiveType = computed(() => {
  if (props.type === 'password' && showPassword.value) return 'text'
  return props.type
})

const effectiveInputmode = computed(() => {
  if (props.inputmode) return props.inputmode
  if (props.type === 'email') return 'email'
  if (props.type === 'tel') return 'tel'
  if (props.type === 'number') return 'decimal'
  if (props.type === 'url') return 'url'
  if (props.type === 'search') return 'search'
  return undefined
})

const displayValue = computed(() => {
  if (props.modelValue === undefined || props.modelValue === null) return ''
  return String(props.modelValue)
})

// Local string ref for number inputs — allows typing "1." without the value snapping back
const isFocused = ref(false)
const localStringValue = ref(displayValue.value)

watch(displayValue, (v) => {
  if (!isFocused.value) localStringValue.value = v
})

const inputDisplayValue = computed(() =>
  props.type === 'number' ? localStringValue.value : displayValue.value
)

function onInput(e: Event) {
  const target = e.target as HTMLInputElement
  if (props.type === 'number') {
    localStringValue.value = target.value
    if (target.value === '' || target.value === '-') {
      emit('update:modelValue', undefined)
    } else {
      const n = parseFloat(target.value)
      if (!isNaN(n)) emit('update:modelValue', n)
    }
  } else {
    emit('update:modelValue', target.value)
  }
}

function onFocus(e: FocusEvent) {
  isFocused.value = true
  emit('focus', e)
}

function onBlur(e: FocusEvent) {
  isFocused.value = false
  // Snap local display to the committed model value on blur
  localStringValue.value = displayValue.value
  emit('blur', e)
}
</script>

<template>
  <div class="kantus-input-wrap">
    <div class="kantus-input" :class="[error && 'is-error', isShaking && 'is-shaking', icon && 'has-icon', type === 'password' && 'has-action']">
      <UIcon v-if="icon" :name="icon" class="kantus-input-icon" />
      <input
        :id="inputId"
        :type="effectiveType"
        :value="inputDisplayValue"
        :placeholder="placeholder || ' '"
        :autocomplete="autocomplete"
        :inputmode="effectiveInputmode"
        :min="min"
        :max="max"
        :step="step"
        :maxlength="maxlength"
        :disabled="disabled"
        :aria-invalid="!!error"
        :aria-describedby="error ? `${inputId}-err` : undefined"
        @input="onInput"
        @blur="onBlur"
        @focus="onFocus"
      >
      <label :for="inputId">{{ label }}<span v-if="required" class="text-error/80">*</span></label>
      <button
        v-if="type === 'password'"
        type="button"
        class="kantus-input-action"
        :title="showPassword ? 'Ocultar' : 'Mostrar'"
        @click="showPassword = !showPassword"
      >
        <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-4 w-4" />
      </button>
    </div>
    <Transition
      enter-active-class="transition-all duration-200"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
    >
      <p v-if="error" :id="`${inputId}-err`" class="text-[11px] text-error mt-1.5 ml-1 flex items-center gap-1">
        <UIcon name="i-lucide-alert-circle" class="h-3 w-3 shrink-0" />
        {{ error }}
      </p>
    </Transition>
    <p v-if="!error && helper" class="text-[11px] text-muted mt-1.5 ml-1">
      {{ helper }}
    </p>
  </div>
</template>

<style scoped>
.kantus-input-wrap { width: 100%; }

.kantus-input {
  position: relative;
  display: flex;
  align-items: center;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--surface-border);
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
  min-height: 56px;
}
:global(html:not(.dark)) .kantus-input {
  background: rgba(255, 255, 255, 0.85);
}

.kantus-input:focus-within {
  background: rgba(255, 255, 255, 0.06);
  border-color: transparent;
  box-shadow:
    0 0 0 1.5px rgba(245, 158, 11, 0.85),
    0 0 22px -4px rgba(245, 158, 11, 0.40);
}
:global(html:not(.dark)) .kantus-input:focus-within {
  background: #fff;
}

.kantus-input.is-error {
  border-color: transparent;
  box-shadow: 0 0 0 1.5px rgb(var(--ui-color-error-500) / 0.7);
}
.kantus-input.is-error:focus-within {
  box-shadow:
    0 0 0 1.5px rgb(var(--ui-color-error-500) / 0.85),
    0 0 20px -4px rgb(var(--ui-color-error-500) / 0.35);
}

.kantus-input > input {
  width: 100%;
  padding: 22px 14px 8px;
  background: transparent;
  border: 0;
  outline: none;
  font-size: 0.95rem;
  color: var(--ui-text-highlighted);
  font-family: inherit;
}
.kantus-input.has-icon > input { padding-left: 44px; }
.kantus-input.has-action > input { padding-right: 44px; }

.kantus-input > input:disabled { opacity: 0.55; cursor: not-allowed; }

.kantus-input > input::placeholder {
  color: transparent;
}

/* For Safari/iOS — remove number input spinners */
.kantus-input > input[type="number"]::-webkit-outer-spin-button,
.kantus-input > input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.kantus-input > input[type="number"] { -moz-appearance: textfield; }

.kantus-input > label {
  position: absolute;
  left: 14px;
  top: 18px;
  color: var(--ui-text-muted);
  font-size: 0.95rem;
  pointer-events: none;
  transform-origin: left top;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
              color 0.2s ease;
  max-width: calc(100% - 28px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kantus-input.has-icon > label { left: 44px; }
.kantus-input > input:focus + label,
.kantus-input > input:not(:placeholder-shown) + label {
  transform: translateY(-10px) scale(0.78);
  color: rgba(245, 158, 11, 1);
}
.kantus-input.is-error > input:focus + label,
.kantus-input.is-error > input:not(:placeholder-shown) + label {
  color: rgb(var(--ui-color-error-500));
}

.kantus-input-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ui-text-muted);
  height: 18px;
  width: 18px;
  pointer-events: none;
  transition: color 0.2s ease;
}
.kantus-input:focus-within .kantus-input-icon { color: rgba(245, 158, 11, 1); }

.kantus-input-action {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  padding: 8px;
  border-radius: 8px;
  color: var(--ui-text-muted);
  background: transparent;
  transition: color 0.2s ease, background 0.2s ease;
  display: inline-flex;
}
.kantus-input-action:hover {
  color: rgba(245, 158, 11, 1);
  background: rgba(245, 158, 11, 0.10);
}
</style>
