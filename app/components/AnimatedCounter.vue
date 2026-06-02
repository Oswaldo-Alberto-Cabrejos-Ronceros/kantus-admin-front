<script setup lang="ts">
const props = withDefaults(defineProps<{
  value: number
  duration?: number
  prefix?: string
  suffix?: string
  decimals?: number
  locale?: string
}>(), {
  duration: 1100,
  prefix: '',
  suffix: '',
  decimals: 0,
  locale: 'es-PE'
})

const display = ref(0)
let rafId: number | null = null

const formatter = computed(() => new Intl.NumberFormat(props.locale, {
  minimumFractionDigits: props.decimals,
  maximumFractionDigits: props.decimals
}))

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3)
}

function animateTo(target: number, from: number) {
  if (rafId !== null) cancelAnimationFrame(rafId)
  const start = performance.now()
  const delta = target - from
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / props.duration)
    display.value = from + delta * easeOutCubic(t)
    if (t < 1) rafId = requestAnimationFrame(step)
    else display.value = target
  }
  rafId = requestAnimationFrame(step)
}

watch(() => props.value, (next, prev) => {
  animateTo(next, typeof prev === 'number' ? prev : 0)
}, { immediate: true })

onUnmounted(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <span class="tabular-nums">
    <span v-if="prefix">{{ prefix }}</span>{{ formatter.format(display) }}<span v-if="suffix">{{ suffix }}</span>
  </span>
</template>
