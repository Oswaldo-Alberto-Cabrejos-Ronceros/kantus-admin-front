<script setup lang="ts" generic="T extends string | number">
interface Option {
  label: string
  value: T
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue: T | undefined
  label: string
  // Acepta objetos arbitrarios: se normalizan en runtime con valueKey/labelKey
  options: Option[] | string[] | T[] | object[]
  icon?: string
  placeholder?: string
  error?: string
  disabled?: boolean
  required?: boolean
  helper?: string
  id?: string
  valueKey?: string
  labelKey?: string
}>(), {
  icon: '',
  placeholder: 'Seleccione…',
  error: '',
  disabled: false,
  required: false,
  helper: '',
  id: '',
  valueKey: 'value',
  labelKey: 'label'
})

const emit = defineEmits<{
  'update:modelValue': [value: T | undefined]
  'blur': [e: FocusEvent]
}>()

const inputId = computed(() => props.id || `kantus-select-${Math.random().toString(36).slice(2, 8)}`)

// ── Shake on error ────────────────────────────────────────────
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

// ── Options normalization ─────────────────────────────────────
const normalizedOptions = computed<Option[]>(() =>
  (props.options as unknown[]).map((opt) => {
    if (opt && typeof opt === 'object') {
      const o = opt as Record<string, unknown>
      return {
        label: String(o[props.labelKey] ?? o.label ?? o.name ?? ''),
        value: (o[props.valueKey] ?? o.value ?? o.id) as T,
        disabled: !!o.disabled
      }
    }
    return { label: String(opt), value: opt as T }
  })
)

const hasValue = computed(() =>
  props.modelValue !== undefined && props.modelValue !== null && (props.modelValue as unknown) !== ''
)

const selectedLabel = computed(() =>
  normalizedOptions.value.find(o => String(o.value) === String(props.modelValue))?.label ?? ''
)

// ── Dropdown state ────────────────────────────────────────────
const isOpen = ref(false)
const focusedIndex = ref(-1)
const wrapRef = ref<HTMLElement>()
const dropStyle = ref<Record<string, string>>({})

function updatePosition() {
  if (!wrapRef.value) return
  const rect = wrapRef.value.getBoundingClientRect()
  dropStyle.value = {
    top: `${rect.bottom + 4}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`
  }
}

function openDrop() {
  if (props.disabled) return
  updatePosition()
  isOpen.value = true
  focusedIndex.value = normalizedOptions.value.findIndex(
    o => String(o.value) === String(props.modelValue)
  )
}

function closeDrop() {
  isOpen.value = false
  emit('blur', new FocusEvent('blur'))
}

function toggleOpen() {
  if (isOpen.value) closeDrop()
  else openDrop()
}

function selectOption(opt: Option) {
  if (opt.disabled) return
  emit('update:modelValue', opt.value)
  closeDrop()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    if (isOpen.value && focusedIndex.value >= 0) {
      const opt = normalizedOptions.value[focusedIndex.value]
      if (opt) selectOption(opt)
    } else {
      toggleOpen()
    }
  } else if (e.key === 'Escape') {
    closeDrop()
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    if (!isOpen.value) {
      openDrop()
      return
    }
    focusedIndex.value = Math.min(focusedIndex.value + 1, normalizedOptions.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    if (!isOpen.value) return
    focusedIndex.value = Math.max(focusedIndex.value - 1, 0)
  }
}
</script>

<template>
  <div ref="wrapRef" class="kantus-input-wrap" style="position: relative">
    <!-- Trigger -->
    <div
      :id="inputId"
      role="combobox"
      :aria-expanded="isOpen"
      :aria-disabled="disabled"
      :tabindex="disabled ? -1 : 0"
      class="kantus-select"
      :class="[
        error && 'is-error',
        isShaking && 'is-shaking',
        icon && 'has-icon',
        (hasValue || isOpen) && 'has-value',
        isOpen && 'is-open',
        disabled && 'is-disabled'
      ]"
      @click="toggleOpen"
      @keydown="onKeydown"
    >
      <UIcon v-if="icon" :name="icon" class="kantus-input-icon" />

      <span class="kantus-select-val">{{ selectedLabel }}</span>

      <label>
        {{ label }}<span v-if="required" class="text-error/80">*</span>
      </label>

      <UIcon
        name="i-lucide-chevron-down"
        class="kantus-select-chevron"
        :class="isOpen && 'is-open'"
      />
    </div>

    <!-- Teleported dropdown — bypasses modal overflow:hidden -->
    <Teleport to="body">
      <!-- Backdrop: captures outside clicks without blocking pointer events on the rest of the page -->
      <div
        v-if="isOpen"
        class="kantus-select-backdrop"
        @pointerdown.stop
        @click="closeDrop"
      />

      <Transition name="ks-drop">
        <ul
          v-if="isOpen"
          role="listbox"
          class="kantus-select-drop"
          :style="dropStyle"
          @pointerdown.stop
        >
          <li
            v-for="(opt, i) in normalizedOptions"
            :key="String(opt.value)"
            role="option"
            :aria-selected="String(opt.value) === String(modelValue)"
            :aria-disabled="opt.disabled"
            class="kantus-select-opt"
            :class="[
              String(opt.value) === String(modelValue) && 'is-selected',
              i === focusedIndex && 'is-focused',
              opt.disabled && 'is-disabled'
            ]"
            @click.stop="selectOption(opt)"
            @mouseenter="focusedIndex = i"
          >
            <UIcon
              v-if="String(opt.value) === String(modelValue)"
              name="i-lucide-check"
              class="h-3.5 w-3.5 shrink-0 text-primary"
            />
            <span v-else class="h-3.5 w-3.5 shrink-0" />
            {{ opt.label }}
          </li>
        </ul>
      </Transition>
    </Teleport>

    <!-- Validation error -->
    <Transition
      enter-active-class="transition-all duration-200"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
    >
      <p
        v-if="error"
        :id="`${inputId}-err`"
        class="text-[11px] text-error mt-1.5 ml-1 flex items-center gap-1"
      >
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

/* ── Trigger ─────────────────────────────────────────────────── */
.kantus-select {
  position: relative;
  display: flex;
  align-items: center;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid var(--surface-border);
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
  min-height: 56px;
  cursor: pointer;
  user-select: none;
  outline: none;
}
:global(html:not(.dark)) .kantus-select {
  background: rgba(255, 255, 255, 0.85);
}

.kantus-select:focus,
.kantus-select.is-open {
  background: rgba(255, 255, 255, 0.06);
  border-color: transparent;
  box-shadow:
    0 0 0 1.5px rgba(245, 158, 11, 0.85),
    0 0 22px -4px rgba(245, 158, 11, 0.40);
}
:global(html:not(.dark)) .kantus-select:focus,
:global(html:not(.dark)) .kantus-select.is-open {
  background: #fff;
}

.kantus-select.is-error {
  border-color: transparent;
  box-shadow: 0 0 0 1.5px rgb(var(--ui-color-error-500) / 0.7);
}
.kantus-select.is-error:focus,
.kantus-select.is-error.is-open {
  box-shadow:
    0 0 0 1.5px rgb(var(--ui-color-error-500) / 0.85),
    0 0 20px -4px rgb(var(--ui-color-error-500) / 0.35);
}
.kantus-select.is-disabled { opacity: 0.55; cursor: not-allowed; }

/* ── Selected value text ────────────────────────────────────── */
.kantus-select-val {
  padding: 22px 40px 8px 14px;
  font-size: 0.95rem;
  color: var(--ui-text-highlighted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
  line-height: 1.2;
}
.kantus-select.has-icon .kantus-select-val { padding-left: 44px; }

/* ── Floating label ─────────────────────────────────────────── */
.kantus-select > label {
  position: absolute;
  left: 14px;
  top: 18px;
  color: var(--ui-text-muted);
  font-size: 0.95rem;
  pointer-events: none;
  transform-origin: left top;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease;
  max-width: calc(100% - 50px);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.kantus-select.has-icon > label { left: 44px; }

.kantus-select.has-value > label,
.kantus-select.is-open > label {
  transform: translateY(-10px) scale(0.78);
  color: rgba(245, 158, 11, 1);
}
.kantus-select.is-error.has-value > label,
.kantus-select.is-error.is-open > label {
  color: rgb(var(--ui-color-error-500));
}

/* ── Leading icon ───────────────────────────────────────────── */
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
.kantus-select:focus .kantus-input-icon,
.kantus-select.is-open .kantus-input-icon { color: rgba(245, 158, 11, 1); }

/* ── Chevron ────────────────────────────────────────────────── */
.kantus-select-chevron {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ui-text-muted);
  height: 18px;
  width: 18px;
  pointer-events: none;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease;
}
.kantus-select.is-open .kantus-select-chevron,
.kantus-select-chevron.is-open {
  color: rgba(245, 158, 11, 1);
  transform: translateY(-50%) rotate(180deg);
}

/* ── Shake animation ────────────────────────────────────────── */
@keyframes ks-shake {
  0%, 100% { transform: translateX(0); }
  20%       { transform: translateX(-6px); }
  40%       { transform: translateX(6px); }
  60%       { transform: translateX(-4px); }
  80%       { transform: translateX(4px); }
}
.kantus-select.is-shaking {
  animation: ks-shake 0.46s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}
</style>

<!-- Dropdown is teleported to body, so these styles must be global -->
<style>
/* ── Dropdown panel ─────────────────────────────────────────── */
/* pointer-events: auto overrides Reka UI's body pointer-events: none (set when a Dialog/Modal opens) */
.kantus-select-drop {
  position: fixed;
  z-index: 9999;
  pointer-events: auto;
  list-style: none;
  margin: 0;
  padding: 4px;
  background: rgba(18, 15, 10, 0.97);
  backdrop-filter: blur(24px) saturate(160%);
  -webkit-backdrop-filter: blur(24px) saturate(160%);
  border: 1px solid rgba(245, 158, 11, 0.22);
  border-radius: 14px;
  box-shadow:
    0 24px 64px -12px rgba(0, 0, 0, 0.75),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  max-height: 240px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(245, 158, 11, 0.3) transparent;
}

html:not(.dark) .kantus-select-drop {
  background: rgba(255, 253, 248, 0.98);
  border-color: rgba(245, 158, 11, 0.18);
  box-shadow:
    0 16px 48px -8px rgba(0, 0, 0, 0.16),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

/* ── Option item ────────────────────────────────────────────── */
.kantus-select-opt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  font-size: 0.9rem;
  color: var(--ui-text, #d8ccbc);
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
  outline: none;
}

.kantus-select-opt:hover,
.kantus-select-opt.is-focused {
  background: rgba(245, 158, 11, 0.10);
  color: var(--ui-text-highlighted, #f2e8d8);
}

html:not(.dark) .kantus-select-opt {
  color: #3a2e1e;
}
html:not(.dark) .kantus-select-opt:hover,
html:not(.dark) .kantus-select-opt.is-focused {
  background: rgba(245, 158, 11, 0.08);
  color: #1a1510;
}

.kantus-select-opt.is-selected {
  color: rgba(245, 158, 11, 1);
  font-weight: 600;
}
.kantus-select-opt.is-selected:hover,
.kantus-select-opt.is-selected.is-focused {
  background: rgba(245, 158, 11, 0.14);
}

.kantus-select-opt.is-disabled {
  opacity: 0.38;
  cursor: not-allowed;
  pointer-events: none;
}

/* ── Dropdown animation ─────────────────────────────────────── */
/* Fade + bloom from trigger — no slide from top */
.ks-drop-enter-active {
  animation: ks-drop-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ks-drop-leave-active {
  animation: ks-drop-out 0.12s ease-in both;
}

@keyframes ks-drop-in {
  from { opacity: 0; transform: scale(0.95) translateY(-6px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes ks-drop-out {
  from { opacity: 1; transform: scale(1) translateY(0); }
  to   { opacity: 0; transform: scale(0.95) translateY(-4px); }
}
</style>
