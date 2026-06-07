<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: string | undefined
  label: string
  icon?: string
  placeholder?: string
  rows?: number
  maxlength?: number
  error?: string
  disabled?: boolean
  required?: boolean
  helper?: string
  id?: string
}>(), {
  icon: '',
  placeholder: '',
  rows: 3,
  maxlength: undefined,
  error: '',
  disabled: false,
  required: false,
  helper: '',
  id: ''
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'blur': [e: FocusEvent]
  'focus': [e: FocusEvent]
}>()

const inputId = computed(() => props.id || `kantus-textarea-${Math.random().toString(36).slice(2, 8)}`)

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

function onInput(e: Event) {
  emit('update:modelValue', (e.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <div class="kantus-input-wrap">
    <div class="kantus-textarea" :class="[error && 'is-error', isShaking && 'is-shaking', icon && 'has-icon']">
      <UIcon v-if="icon" :name="icon" class="kantus-input-icon" />
      <textarea
        :id="inputId"
        :value="modelValue ?? ''"
        :placeholder="placeholder || ' '"
        :rows="rows"
        :maxlength="maxlength"
        :disabled="disabled"
        :aria-invalid="!!error"
        :aria-describedby="error ? `${inputId}-err` : undefined"
        @input="onInput"
        @blur="emit('blur', $event)"
        @focus="emit('focus', $event)"
      />
      <label :for="inputId">{{ label }}<span v-if="required" class="text-error/80">*</span></label>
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

.kantus-textarea {
  position: relative;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--surface-border);
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}
:global(html:not(.dark)) .kantus-textarea { background: rgba(255, 255, 255, 0.85); }

.kantus-textarea:focus-within {
  background: rgba(255, 255, 255, 0.06);
  border-color: transparent;
  box-shadow:
    0 0 0 1.5px rgba(245, 158, 11, 0.85),
    0 0 22px -4px rgba(245, 158, 11, 0.40);
}
:global(html:not(.dark)) .kantus-textarea:focus-within { background: #fff; }

.kantus-textarea.is-error {
  border-color: transparent;
  box-shadow: 0 0 0 1.5px rgb(var(--ui-color-error-500) / 0.7);
}

.kantus-textarea > textarea {
  width: 100%;
  padding: 24px 14px 10px;
  background: transparent;
  border: 0;
  outline: none;
  font-size: 0.95rem;
  color: var(--ui-text-highlighted);
  font-family: inherit;
  resize: vertical;
  min-height: 84px;
  line-height: 1.5;
}
.kantus-textarea.has-icon > textarea { padding-left: 44px; }
.kantus-textarea > textarea::placeholder { color: transparent; }

.kantus-textarea > label {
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
  background: transparent;
}
.kantus-textarea.has-icon > label { left: 44px; }
.kantus-textarea > textarea:focus + label,
.kantus-textarea > textarea:not(:placeholder-shown) + label {
  transform: translateY(-10px) scale(0.78);
  color: rgba(245, 158, 11, 1);
}
.kantus-textarea.is-error > textarea:focus + label,
.kantus-textarea.is-error > textarea:not(:placeholder-shown) + label {
  color: rgb(var(--ui-color-error-500));
}

.kantus-input-icon {
  position: absolute;
  left: 14px;
  top: 22px;
  color: var(--ui-text-muted);
  height: 18px;
  width: 18px;
  pointer-events: none;
  transition: color 0.2s ease;
}
.kantus-textarea:focus-within .kantus-input-icon { color: rgba(245, 158, 11, 1); }
</style>
