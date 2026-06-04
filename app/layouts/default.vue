<script lang="ts" setup>
const open = ref(false)
const route = useRoute()

interface NavItem {
  label: string
  icon: string
  to: string
}

const links: NavItem[] = [
  { label: 'Inicio',          icon: 'i-lucide-house',             to: '/' },
  { label: 'Gestión de carta', icon: 'i-lucide-receipt-text',     to: '/gestion-carta' },
  { label: 'Pedidos / Cocina', icon: 'i-lucide-cooking-pot',      to: '/pedidos-cocina' },
  { label: 'Cajas',            icon: 'i-lucide-hand-coins',       to: '/cajas' },
  { label: 'Inventario',       icon: 'i-lucide-archive',          to: '/inventario' },
  { label: 'Mesas',            icon: 'i-lucide-table',            to: '/mesas' },
  { label: 'Empleados',        icon: 'i-lucide-square-user-round', to: '/empleados' },
  { label: 'Ingresos',         icon: 'i-lucide-banknote',         to: '/ingresos' }
]

const isActive = (to: string) => {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(to + '/')
}

function onItemClick() {
  open.value = false
}
</script>

<template>
  <div class="relative min-h-screen mesh-bg-warm noise-overlay">
    <UDashboardGroup unit="rem">
      <UDashboardSidebar
        id="default"
        v-model:open="open"
        collapsible
        resizable
        class="glass-sidebar border-r border-default/40"
        :ui="{
          footer: 'lg:border-t lg:border-default/40 lg:pt-3'
        }"
      >
        <template #header="{ collapsed }">
          <LogoTitle :show-title="!collapsed" />
        </template>

        <template #default="{ collapsed }">
          <nav class="flex flex-col gap-1 py-1">
            <template v-for="(link, i) in links" :key="link.to">
              <UTooltip
                v-if="collapsed"
                :text="link.label"
                :delay-duration="100"
              >
                <NuxtLink
                  :to="link.to"
                  class="kantus-nav-item group"
                  :class="isActive(link.to) && 'is-active'"
                  v-motion
                  :initial="{ opacity: 0, x: -16 }"
                  :enter="{ opacity: 1, x: 0, transition: { duration: 350, delay: 80 + i * 45 } }"
                  @click="onItemClick"
                >
                  <span v-if="isActive(link.to)" class="magnetic-blob" />
                  <UIcon
                    :name="link.icon"
                    class="relative z-10 h-[18px] w-[18px] shrink-0 transition-colors"
                    :class="isActive(link.to) ? 'text-primary' : 'text-muted group-hover:text-default'"
                  />
                </NuxtLink>
              </UTooltip>

              <NuxtLink
                v-else
                :to="link.to"
                class="kantus-nav-item group"
                :class="isActive(link.to) && 'is-active'"
                v-motion
                :initial="{ opacity: 0, x: -16 }"
                :enter="{ opacity: 1, x: 0, transition: { duration: 350, delay: 80 + i * 45 } }"
                @click="onItemClick"
              >
                <span v-if="isActive(link.to)" class="magnetic-blob" />
                <UIcon
                  :name="link.icon"
                  class="relative z-10 h-[18px] w-[18px] shrink-0 transition-colors"
                  :class="isActive(link.to) ? 'text-primary' : 'text-muted group-hover:text-default'"
                />
                <span
                  class="relative z-10 text-sm font-medium transition-colors"
                  :class="isActive(link.to) ? 'text-highlighted' : 'text-toned group-hover:text-highlighted'"
                >
                  {{ link.label }}
                </span>
                <span
                  v-if="isActive(link.to)"
                  class="relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_10px_rgba(245,158,11,0.8)]"
                />
              </NuxtLink>
            </template>
          </nav>
        </template>

        <template #footer="{ collapsed }">
          <UserMenu :collapsed="collapsed" />
        </template>
      </UDashboardSidebar>

      <slot />
    </UDashboardGroup>
  </div>
</template>

<style scoped>
.kantus-nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.55rem 0.7rem;
  border-radius: 10px;
  isolation: isolate;
  cursor: pointer;
  user-select: none;
}
.kantus-nav-item:hover {
  background: rgba(245, 158, 11, 0.06);
}
.dark .kantus-nav-item:hover {
  background: rgba(245, 158, 11, 0.10);
}
</style>
