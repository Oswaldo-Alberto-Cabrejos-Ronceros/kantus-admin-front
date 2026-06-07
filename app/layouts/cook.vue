<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui'

const open = ref(false)

const links = [
  {
    label: 'Pedidos',
    icon: 'i-lucide-cooking-pot',
    to: '/pedidos-cocina',
    onSelect: () => { open.value = false }
  },
  {
    label: 'Recetas',
    icon: 'i-lucide-book-open',
    to: '/cocina/recetas',
    onSelect: () => { open.value = false }
  },
  {
    label: 'Mis Solicitudes',
    icon: 'i-lucide-clipboard-list',
    to: '/cocina/mis-solicitudes',
    onSelect: () => { open.value = false }
  }
] as NavigationMenuItem[]
</script>

<template>
  <div class="relative min-h-screen mesh-bg-warm noise-overlay">
    <UDashboardGroup unit="rem">
      <UDashboardSidebar
        id="default"
        v-model:open="open"
        collapsible
        resizable
        class="bg-elevated/25 gradient-sidebar"
        :ui="{ footer: 'lg:border-t lg:border-default' }"
      >
        <template #header="{ collapsed }">
          <LogoTitle :show-title="!collapsed" />
        </template>

        <template #default="{ collapsed }">
          <UNavigationMenu
            :collapsed="collapsed"
            :items="links"
            orientation="vertical"
            tooltip
            popover
          />
          <UNavigationMenu
            :collapsed="collapsed"
            orientation="vertical"
            tooltip
            class="mt-auto"
          />
        </template>

        <template #footer="{ collapsed }">
          <UserMenu :collapsed="collapsed" />
        </template>
      </UDashboardSidebar>

      <slot />
    </UDashboardGroup>
  </div>
</template>
