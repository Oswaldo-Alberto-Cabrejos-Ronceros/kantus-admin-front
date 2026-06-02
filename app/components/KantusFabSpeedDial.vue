<script setup lang="ts">
import { ref, computed } from 'vue'

interface SpeedDialAction {
  key: string
  label: string
  icon: string
  color?: 'primary' | 'success' | 'info' | 'warning' | 'error' | 'neutral'
  onClick: () => void
}

const props = withDefaults(defineProps<{
  actions: SpeedDialAction[]
  icon?: string
  ariaLabel?: string
  /** Hide on screens >= sm. Default true. */
  mobileOnly?: boolean
}>(), {
  icon: 'i-lucide-plus',
  ariaLabel: 'Acciones rápidas',
  mobileOnly: true
})

const isOpen = ref(false)

function toggle() {
  isOpen.value = !isOpen.value
}

function handleAction(action: SpeedDialAction) {
  isOpen.value = false
  // Wait for closing animation to start before triggering
  setTimeout(() => action.onClick(), 80)
}

const colorClasses = (color?: string) => {
  switch (color) {
    case 'success': return 'bg-success/15 text-success ring-1 ring-success/30'
    case 'info':    return 'bg-info/15 text-info ring-1 ring-info/30'
    case 'warning': return 'bg-warning/15 text-warning ring-1 ring-warning/30'
    case 'error':   return 'bg-error/15 text-error ring-1 ring-error/30'
    case 'neutral': return 'bg-neutral/15 text-muted ring-1 ring-neutral/30'
    default:        return 'bg-primary/15 text-primary ring-1 ring-primary/30'
  }
}

const orderedActions = computed(() => [...props.actions].reverse())
</script>

<template>
  <div :class="mobileOnly && 'sm:hidden'">
    <!-- Backdrop -->
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="isOpen"
        class="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
        @click="isOpen = false"
      />
    </Transition>

    <!-- Action labels + icons (stack above the main FAB) -->
    <ul class="kantus-fab-stack" :class="isOpen && 'is-open'">
      <li
        v-for="(action, idx) in orderedActions"
        :key="action.key"
      >
        <button
          type="button"
          class="kantus-fab-action group"
          :style="{ transitionDelay: isOpen ? `${idx * 35}ms` : `${(orderedActions.length - idx) * 25}ms` }"
          @click="handleAction(action)"
        >
          <span class="kantus-fab-action-label">{{ action.label }}</span>
          <span class="kantus-fab-action-icon" :class="colorClasses(action.color)">
            <UIcon :name="action.icon" class="h-5 w-5" />
          </span>
        </button>
      </li>
    </ul>

    <!-- Main trigger -->
    <button
      v-motion
      :hovered="{ scale: 1.05 }"
      :tapped="{ scale: 0.92 }"
      type="button"
      class="kantus-fab-trigger"
      :class="isOpen && 'is-open'"
      :aria-label="ariaLabel"
      :aria-expanded="isOpen"
      @click="toggle"
    >
      <UIcon
        :name="icon"
        class="h-6 w-6 text-white transition-transform duration-300"
        :class="isOpen && 'rotate-45'"
      />
    </button>
  </div>
</template>

<style scoped>
.kantus-fab-trigger {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom, 0) + 1.25rem);
  right: 1.25rem;
  z-index: 40;
  width: 60px;
  height: 60px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--gradient-ember);
  box-shadow:
    0 14px 40px -10px rgba(234, 88, 12, 0.55),
    0 0 22px -6px rgba(245, 158, 11, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  cursor: pointer;
  transition: box-shadow 0.3s ease, transform 0.2s ease;
}

.kantus-fab-stack {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom, 0) + 5.5rem);
  right: 1.25rem;
  z-index: 40;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
  pointer-events: none;
}
.kantus-fab-stack > li {
  opacity: 0;
  transform: translateY(20px) scale(0.7);
  transition: opacity 0.3s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}
.kantus-fab-stack.is-open > li {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.kantus-fab-action {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  background: transparent;
  cursor: pointer;
}

.kantus-fab-action-label {
  padding: 8px 14px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--ui-text-highlighted);
  background: var(--ui-bg-elevated);
  border: 1px solid var(--surface-border);
  box-shadow: 0 6px 18px -6px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
}
:global(.dark) .kantus-fab-action-label {
  background: rgba(40, 32, 22, 0.95);
}

.kantus-fab-action-icon {
  width: 48px;
  height: 48px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--ui-bg-elevated);
  box-shadow: 0 8px 22px -6px rgba(0, 0, 0, 0.35);
  transition: transform 0.2s ease;
}
:global(.dark) .kantus-fab-action-icon {
  background: rgba(40, 32, 22, 0.95);
}
.kantus-fab-action:active .kantus-fab-action-icon { transform: scale(0.92); }
</style>
