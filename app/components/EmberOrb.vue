<script setup lang="ts">
withDefaults(defineProps<{
  size?: number
  color?: 'amber' | 'orange' | 'wine'
  opacity?: number
  float?: boolean
  pulse?: boolean
  blur?: number
  delay?: number
}>(), {
  size: 320,
  color: 'amber',
  opacity: 0.55,
  float: true,
  pulse: true,
  blur: 60,
  delay: 0
})
</script>

<template>
  <span
    class="pointer-events-none absolute rounded-full"
    :class="[
      float && 'animate-orb-float',
      pulse && 'animate-orb-pulse'
    ]"
    :style="{
      width: size + 'px',
      height: size + 'px',
      opacity,
      filter: `blur(${blur}px)`,
      animationDelay: delay + 'ms',
      background: color === 'amber'
        ? 'radial-gradient(circle at 35% 35%, rgba(254, 211, 134, 0.95), rgba(245, 158, 11, 0.65) 45%, rgba(180, 83, 9, 0.0) 75%)'
        : color === 'orange'
          ? 'radial-gradient(circle at 35% 35%, rgba(254, 199, 154, 0.95), rgba(234, 88, 12, 0.6) 45%, rgba(120, 53, 15, 0.0) 75%)'
          : 'radial-gradient(circle at 35% 35%, rgba(190, 70, 70, 0.85), rgba(124, 29, 29, 0.55) 45%, rgba(60, 10, 10, 0.0) 75%)'
    }"
  />
</template>
