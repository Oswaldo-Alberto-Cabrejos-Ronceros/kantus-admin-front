<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

defineProps<{
  collapsed?: boolean
}>()

const { useLogout, displayName, user } = useAuth()

const logoutAction = () => {
  try {
    useLogout()
  } catch {
    // logout errors are non-actionable in the UI
  }
}

const colorMode = useColorMode()

const items = computed<DropdownMenuItem[][]>(() => [
  [{
    label: 'Modo',
    icon: 'i-lucide-sun-moon',
    children: [{
      label: 'Claro',
      icon: 'i-lucide-sun',
      type: 'checkbox',
      checked: colorMode.value === 'light',
      onSelect(e: Event) {
        e.preventDefault()
        colorMode.preference = 'light'
      }
    }, {
      label: 'Oscuro',
      icon: 'i-lucide-moon',
      type: 'checkbox',
      checked: colorMode.value === 'dark',
      onUpdateChecked(checked: boolean) {
        if (checked) {
          colorMode.preference = 'dark'
        }
      },
      onSelect(e: Event) {
        e.preventDefault()
      }
    }] }],
  [
    {
      label: 'Cerrar sesión',
      icon: 'i-lucide-log-out',
      onSelect(e: Event) {
        e.preventDefault()
        logoutAction()
      }
    }
  ]
])
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: 'center', collisionPadding: 12 }"
    :ui="{
      content: collapsed ? 'w-48' : 'w-(--reka-dropdown-menu-trigger-width)'
    }"
  >
    <UButton
      color="neutral"
      variant="ghost"
      block
      :square="collapsed"
      class="data-[state=open]:bg-elevated group transition-all"
      :ui="{
        trailingIcon: 'text-dimmed'
      }"
    >
      <template #leading>
        <div
          v-motion
          :hovered="{ scale: 1.06 }"
          class="relative flex items-center justify-center h-8 w-8 rounded-full text-white font-semibold text-xs shadow-md shadow-orange-900/30"
          style="background: var(--gradient-ember);"
        >
          <span class="relative z-10">
            {{ user?.name?.charAt(0) || 'U' }}{{ user?.lastname?.charAt(0) || '' }}
          </span>
          <!-- Animated ring -->
          <span class="absolute inset-0 rounded-full ring-2 ring-primary/40 group-hover:ring-primary/70 transition-all" />
          <span class="absolute -inset-0.5 rounded-full bg-primary/30 blur-md opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </template>
      <template v-if="!collapsed" #default>
        <div class="flex flex-col items-start min-w-0">
          <span class="text-sm font-semibold truncate w-full text-left text-highlighted">{{ displayName }}</span>
          <span class="text-[10px] font-medium text-muted uppercase tracking-[0.18em]">{{ user?.role || 'Usuario' }}</span>
        </div>
      </template>
      <template v-if="!collapsed" #trailing>
        <UIcon name="i-lucide-chevrons-up-down" class="text-dimmed h-4 w-4 transition-transform group-hover:scale-110" />
      </template>
    </UButton>
  </UDropdownMenu>
</template>
