/**
 * Middleware para la página /chat.
 * Elige el layout correcto según el rol del usuario sin causar re-mount
 * del sidebar (a diferencia de <NuxtLayout :name="..."> en el template).
 */
export default defineNuxtRouteMiddleware(() => {
  const authStore = useAuthStore()
  const layout = authStore.user?.role === 'CAJERO' ? 'cashier' : 'admin'
  setPageLayout(layout)
})
