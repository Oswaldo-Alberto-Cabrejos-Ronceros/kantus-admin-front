<script setup lang="ts">
export interface HomeStat {
  title: string
  icon: string
  value: string | number
  variation?: number
  prefix?: string
  suffix?: string
}

withDefaults(defineProps<{
  stats: HomeStat[]
  columns?: number
}>(), {
  columns: 4
})

function isNumeric(v: string | number): v is number {
  return typeof v === 'number'
}
</script>

<template>
  <div
    class="grid gap-4 sm:gap-5"
    :class="columns === 3 ? 'lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'"
  >
    <div
      v-for="(stat, index) in stats"
      :key="index"
      v-motion
      :initial="{ opacity: 0, y: 22, scale: 0.96 }"
      :visible-once="{
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { duration: 500, delay: index * 90, type: 'spring', stiffness: 180, damping: 18 }
      }"
      :hovered="{ y: -4 }"
      class="kantus-stat group"
    >
      <!-- Background decorative blob -->
      <span
        class="kantus-stat-blob"
        :style="{
          background: stat.variation && stat.variation < 0
            ? 'radial-gradient(circle at 50% 50%, rgba(239,68,68,0.35), transparent 70%)'
            : 'radial-gradient(circle at 50% 50%, rgba(245,158,11,0.45), transparent 70%)'
        }"
      />

      <!-- Heading -->
      <div class="relative flex items-start justify-between gap-3 mb-4">
        <div class="flex-1 min-w-0">
          <p class="text-[10px] font-semibold tracking-[0.22em] uppercase text-muted mb-1.5">
            {{ stat.title }}
          </p>
        </div>
        <div
          class="relative shrink-0 flex items-center justify-center h-10 w-10 rounded-xl text-primary"
          style="background: linear-gradient(135deg, rgba(245,158,11,0.18), rgba(234,88,12,0.10)); box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);"
        >
          <UIcon :name="stat.icon" class="h-5 w-5" />
          <span class="absolute -inset-1 rounded-xl bg-primary/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>

      <!-- Value + variation -->
      <div class="relative flex items-end gap-2.5">
        <span class="text-3xl xl:text-[2rem] font-extrabold text-highlighted leading-none">
          <AnimatedCounter
            v-if="isNumeric(stat.value)"
            :value="stat.value"
            :prefix="stat.prefix"
            :suffix="stat.suffix"
          />
          <template v-else>
            {{ stat.prefix }}{{ stat.value }}{{ stat.suffix }}
          </template>
        </span>
        <span
          v-if="stat.variation !== undefined"
          v-motion
          :initial="{ opacity: 0, scale: 0.5 }"
          :visible-once="{ opacity: 1, scale: 1, transition: { duration: 350, delay: 300 + index * 90 } }"
          class="inline-flex items-center gap-0.5 mb-1 text-[11px] font-semibold px-1.5 py-0.5 rounded-md"
          :class="stat.variation > 0
            ? 'bg-success/10 text-success ring-1 ring-success/20'
            : stat.variation < 0
              ? 'bg-error/10 text-error ring-1 ring-error/20'
              : 'bg-neutral/10 text-muted ring-1 ring-neutral/20'"
        >
          <UIcon
            :name="stat.variation > 0
              ? 'i-lucide-trending-up'
              : stat.variation < 0
                ? 'i-lucide-trending-down'
                : 'i-lucide-minus'"
            class="h-3 w-3"
          />
          {{ stat.variation > 0 ? '+' : '' }}{{ stat.variation }}%
        </span>
      </div>

      <!-- Hover gradient border -->
      <span class="kantus-stat-border" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
.kantus-stat {
  position: relative;
  padding: 1.25rem 1.25rem 1.35rem;
  border-radius: 18px;
  background: var(--surface-glass);
  border: 1px solid var(--surface-border);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
  isolation: isolate;
  overflow: hidden;
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
  cursor: default;
}
.kantus-stat:hover {
  border-color: rgba(245, 158, 11, 0.28);
  box-shadow:
    0 20px 50px -16px rgba(0, 0, 0, 0.18),
    0 0 28px -10px rgba(245, 158, 11, 0.35);
}
:global(.dark) .kantus-stat {
  background: rgba(28, 22, 14, 0.55);
}
:global(.dark) .kantus-stat:hover {
  box-shadow:
    0 24px 60px -16px rgba(0, 0, 0, 0.6),
    0 0 36px -10px rgba(245, 158, 11, 0.40);
}

.kantus-stat-blob {
  position: absolute;
  right: -40px;
  top: -40px;
  height: 140px;
  width: 140px;
  border-radius: 9999px;
  opacity: 0.25;
  filter: blur(28px);
  transition: opacity 0.4s ease, transform 0.6s ease;
  z-index: 0;
}
.kantus-stat:hover .kantus-stat-blob {
  opacity: 0.55;
  transform: scale(1.15);
}

.kantus-stat-border {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: linear-gradient(135deg,
    rgba(245, 158, 11, 0.55),
    rgba(234, 88, 12, 0.35),
    rgba(124, 29, 29, 0.20));
  padding: 1px;
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
          mask-composite: exclude;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.kantus-stat:hover .kantus-stat-border {
  opacity: 1;
}
</style>
