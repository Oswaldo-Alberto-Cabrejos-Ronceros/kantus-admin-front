<script setup lang="ts">
defineProps({
  showTitle: Boolean
})
</script>

<template>
  <div class="flex flex-row items-center gap-2.5 overflow-hidden py-1">
    <div
      v-motion
      :initial="{ opacity: 0, scale: 0.6, rotate: -8 }"
      :enter="{ opacity: 1, scale: 1, rotate: 0, transition: { duration: 600, type: 'spring', stiffness: 220, damping: 14 } }"
      class="relative h-9 w-9 shrink-0 rounded-xl overflow-hidden glow-ring-ember shadow-[0_4px_16px_-4px_rgba(245,158,11,0.55)]"
    >
      <img
        src="/image/logo.jpg"
        alt="Kantus"
        class="h-full w-full object-cover"
      >
      <!-- Subtle inner shine -->
      <span class="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/10 to-white/30 mix-blend-overlay" />
    </div>

    <Transition
      enter-active-class="transition-all duration-300 ease-out"
      enter-from-class="opacity-0 -translate-x-1"
      enter-to-class="opacity-100 translate-x-0"
      leave-active-class="transition-all duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showTitle" class="flex flex-col leading-none">
        <h3 class="text-base font-extrabold tracking-tight">
          <span class="text-ember-gradient">Kantus</span>
        </h3>
        <span class="text-[10px] font-semibold text-muted tracking-[0.25em] uppercase mt-0.5">
          Pollería
        </span>
      </div>
    </Transition>
  </div>
</template>
