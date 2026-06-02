<script setup lang="ts">
withDefaults(defineProps<{
  icon?: string
  label?: string
  ariaLabel?: string
  /** Hide on screens >= sm. Default true (FAB is a mobile pattern). */
  mobileOnly?: boolean
}>(), {
  icon: 'i-lucide-plus',
  label: '',
  ariaLabel: 'Acción principal',
  mobileOnly: true
})

const emit = defineEmits<{ click: [] }>()
</script>

<template>
  <button
    v-motion
    :hovered="{ scale: 1.05 }"
    :tapped="{ scale: 0.92 }"
    type="button"
    class="kantus-fab-trigger"
    :class="mobileOnly && 'sm:hidden'"
    :aria-label="label || ariaLabel"
    @click="emit('click')"
  >
    <UIcon :name="icon" class="h-6 w-6 text-white shrink-0" />
    <span v-if="label" class="hidden xs:inline text-sm font-semibold text-white pr-1">{{ label }}</span>
  </button>
</template>

<style scoped>
.kantus-fab-trigger {
  position: fixed;
  bottom: calc(env(safe-area-inset-bottom, 0) + 1.25rem);
  right: 1.25rem;
  z-index: 40;
  min-width: 60px;
  min-height: 60px;
  padding: 0 18px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--gradient-ember);
  box-shadow:
    0 14px 40px -10px rgba(234, 88, 12, 0.55),
    0 0 22px -6px rgba(245, 158, 11, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.18);
  cursor: pointer;
  transition: box-shadow 0.3s ease, transform 0.2s ease;
  justify-content: center;
}
</style>
