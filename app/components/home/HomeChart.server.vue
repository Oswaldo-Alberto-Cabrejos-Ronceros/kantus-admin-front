<template>
  <div class="relative overflow-hidden rounded-2xl border border-default/60 bg-default min-h-[24rem]">
    <span class="absolute inset-0 pointer-events-none gradient-ember-soft opacity-60" />
    <span class="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

    <div class="relative px-6 pt-5 pb-4 border-b border-default/40">
      <p class="inline-flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] uppercase text-muted mb-2">
        <span class="inline-block h-1.5 w-1.5 rounded-full bg-primary/70" />
        Ventas del periodo
      </p>
      <p class="text-4xl font-extrabold leading-none">
        <span class="text-ember-gradient">S/ —</span>
      </p>
    </div>

    <div class="relative h-80 sm:h-96 flex items-center justify-center">
      <UIcon name="i-lucide-loader-2" class="h-6 w-6 text-muted animate-spin" />
    </div>
  </div>
</template>
