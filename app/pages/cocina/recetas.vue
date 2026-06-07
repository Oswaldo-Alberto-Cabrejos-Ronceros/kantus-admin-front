<template>
  <UDashboardPanel id="cocina-recetas">
    <template #header>
      <UDashboardNavbar title="Recetas" :ui="{ right: 'gap-2' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <UInput
            v-model="search"
            icon="i-lucide-search"
            placeholder="Buscar…"
            size="sm"
            class="w-36 md:w-48"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-col overflow-y-auto h-full">
        <!-- ── Dashboard de estado ─────────────────────────────────────────── -->
        <div class="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-3 px-4 py-4 border-b border-default">
          <div class="rounded-xl border border-default bg-elevated/30 px-4 py-3 flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <UIcon name="i-lucide-utensils" class="w-4 h-4 text-primary" />
            </div>
            <div>
              <p class="text-xs text-muted leading-none mb-0.5">
                Total
              </p>
              <p class="text-2xl font-bold text-highlighted tabular-nums">
                {{ totalProducts }}
              </p>
            </div>
          </div>

          <div class="rounded-xl border border-default bg-elevated/30 px-4 py-3 flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-success/10 flex items-center justify-center shrink-0">
              <UIcon name="i-lucide-book-check" class="w-4 h-4 text-success" />
            </div>
            <div>
              <p class="text-xs text-muted leading-none mb-0.5">
                Con receta
              </p>
              <p class="text-2xl font-bold text-success tabular-nums">
                {{ withRecipe }}
              </p>
            </div>
          </div>

          <div class="rounded-xl border border-default bg-elevated/30 px-4 py-3 flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-warning/10 flex items-center justify-center shrink-0">
              <UIcon name="i-lucide-book-x" class="w-4 h-4 text-warning" />
            </div>
            <div>
              <p class="text-xs text-muted leading-none mb-0.5">
                Sin receta
              </p>
              <p class="text-2xl font-bold text-warning tabular-nums">
                {{ withoutRecipe }}
              </p>
            </div>
          </div>

          <div class="rounded-xl border border-default bg-elevated/30 px-4 py-3 flex flex-col justify-center gap-2">
            <div class="flex items-center justify-between">
              <p class="text-xs text-muted">
                Completado
              </p>
              <p class="text-sm font-bold text-highlighted tabular-nums">
                {{ completionPct }}%
              </p>
            </div>
            <div class="w-full h-2 rounded-full bg-default overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500"
                :class="completionPct === 100 ? 'bg-success' : completionPct >= 50 ? 'bg-primary' : 'bg-warning'"
                :style="{ width: `${completionPct}%` }"
              />
            </div>
          </div>
        </div>

        <!-- ── Solicitudes pendientes del cocinero ───────────────────────────── -->
        <div v-if="pendingMyRequests.length" class="shrink-0 px-4 py-2 border-b border-warning/30 bg-warning/5 flex items-center gap-2">
          <UIcon name="i-lucide-clock" class="w-4 h-4 text-warning shrink-0" />
          <p class="text-xs text-warning font-medium">
            Tienes {{ pendingMyRequests.length }} solicitud{{ pendingMyRequests.length !== 1 ? 'es' : '' }} de cambio pendiente{{ pendingMyRequests.length !== 1 ? 's' : '' }} de revisión por el admin.
          </p>
        </div>

        <!-- ── Contenido: sidebar + lista ──────────────────────────────────── -->
        <div class="flex flex-1">
          <!-- Sidebar categorías (desktop) -->
          <aside class="hidden md:flex flex-col w-52 shrink-0 border-r border-default py-3 px-2 gap-0.5">
            <p class="text-xs font-semibold text-muted uppercase tracking-wider px-2 mb-2">
              Categorías
            </p>

            <button
              class="flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left"
              :class="activeCategoryId === null
                ? 'bg-primary/10 text-primary'
                : 'text-muted hover:bg-elevated hover:text-default'"
              @click="activeCategoryId = null; openProductId = null"
            >
              <span class="flex items-center gap-2 text-xs">
                <UIcon name="i-lucide-layout-grid" class="w-3.5 h-3.5 shrink-0" />
                Todos
              </span>
              <span class="text-xs font-semibold tabular-nums">{{ totalProducts }}</span>
            </button>

            <button
              v-for="cat in menuCategories"
              :key="cat.id"
              class="flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left group"
              :class="activeCategoryId === cat.id
                ? 'bg-primary/10 text-primary'
                : 'text-muted hover:bg-elevated hover:text-default'"
              @click="activeCategoryId = cat.id; openProductId = null"
            >
              <span class="flex items-center gap-2 min-w-0">
                <span class="w-1.5 h-1.5 rounded-full shrink-0 bg-current opacity-50" />
                <span class="truncate text-xs">{{ cat.name }}</span>
              </span>
              <div class="flex items-center gap-1 shrink-0">
                <!-- Dot naranja si hay sin receta en esta cat -->
                <span
                  v-if="missingInCategory(cat.id) > 0"
                  class="w-1.5 h-1.5 rounded-full bg-warning"
                />
                <span class="text-xs font-semibold tabular-nums">{{ productsByCategory(cat.id).length }}</span>
              </div>
            </button>
          </aside>

          <!-- Contenido principal -->
          <div class="flex-1 min-w-0">
            <!-- Tabs categoría móvil -->
            <div class="md:hidden flex gap-1.5 px-4 py-2 overflow-x-auto scrollbar-none border-b border-default">
              <button
                class="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                :class="activeCategoryId === null ? 'bg-primary text-white' : 'text-muted hover:bg-elevated'"
                @click="activeCategoryId = null; openProductId = null"
              >
                Todos ({{ totalProducts }})
              </button>
              <button
                v-for="cat in menuCategories"
                :key="cat.id"
                class="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                :class="activeCategoryId === cat.id ? 'bg-primary text-white' : 'text-muted hover:bg-elevated'"
                @click="activeCategoryId = cat.id; openProductId = null"
              >
                {{ cat.name }} ({{ productsByCategory(cat.id).length }})
              </button>
            </div>

            <!-- Lista de productos -->
            <div class="px-4 py-4 flex flex-col gap-3">
              <div v-if="isPendingProducts" class="flex items-center justify-center gap-2 text-muted text-sm py-16">
                <UIcon name="i-lucide-loader-circle" class="w-4 h-4 animate-spin" />
                Cargando…
              </div>

              <div v-else-if="!visibleProducts.length" class="flex flex-col items-center justify-center py-16 text-muted gap-2">
                <UIcon name="i-lucide-search-x" class="w-8 h-8 opacity-25" />
                <p class="text-sm">
                  Sin resultados
                </p>
              </div>

              <template v-else>
                <div
                  v-for="product in visibleProducts"
                  :key="product.id"
                  class="rounded-xl border transition-colors overflow-hidden"
                  :class="openProductId === product.id ? 'border-primary/30 bg-default' : 'border-default bg-default'"
                >
                  <!-- Fila del producto -->
                  <button
                    class="w-full flex items-center gap-4 px-4 py-4 hover:bg-elevated/40 transition-colors text-left"
                    @click="toggleProduct(product.id)"
                  >
                    <!-- Icono estado receta -->
                    <div
                      class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      :class="{
                        'bg-success/10': recipeStatus(product.id) === 'has',
                        'bg-warning/10': recipeStatus(product.id) === 'none',
                        'bg-elevated': recipeStatus(product.id) === 'loading'
                      }"
                    >
                      <UIcon
                        v-if="recipeStatus(product.id) === 'loading'"
                        name="i-lucide-loader-2"
                        class="w-5 h-5 text-muted animate-spin"
                      />
                      <UIcon
                        v-else
                        :name="recipeStatus(product.id) === 'has' ? 'i-lucide-book-check' : 'i-lucide-book-open'"
                        class="w-5 h-5"
                        :class="recipeStatus(product.id) === 'has' ? 'text-success' : 'text-warning'"
                      />
                    </div>

                    <!-- Info producto -->
                    <div class="flex-1 min-w-0">
                      <p class="text-base font-semibold text-highlighted truncate">
                        {{ product.name }}
                      </p>
                      <p class="text-sm mt-0.5">
                        <template v-if="recipeStatus(product.id) === 'has'">
                          <span v-if="recipeMap[product.id]?.length" class="text-success">
                            ✓ {{ recipeMap[product.id]?.length }} ingrediente{{ recipeMap[product.id]?.length !== 1 ? 's' : '' }} configurado{{ recipeMap[product.id]?.length !== 1 ? 's' : '' }}
                          </span>
                          <span v-else class="text-success">✓ Receta configurada</span>
                        </template>
                        <span v-else-if="recipeStatus(product.id) === 'none'" class="text-warning">⚠ Sin receta configurada</span>
                        <span v-else class="text-muted text-xs">Verificando…</span>
                      </p>
                    </div>

                    <!-- Precio + chevron -->
                    <div class="flex items-center gap-4 shrink-0">
                      <span class="text-base font-bold text-primary hidden sm:block">S/ {{ product.price }}</span>
                      <UIcon
                        :name="openProductId === product.id ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                        class="w-5 h-5 text-muted"
                      />
                    </div>
                  </button>

                  <!-- Editor de receta (expandible) -->
                  <div v-if="openProductId === product.id" class="border-t border-default/70 px-4 py-4 bg-elevated/20">
                    <!-- Loading -->
                    <div v-if="loadingRecipeId === product.id" class="flex items-center gap-2 text-xs text-muted py-2">
                      <UIcon name="i-lucide-loader-2" class="w-3.5 h-3.5 animate-spin" />
                      Cargando receta…
                    </div>

                    <template v-else>
                      <!-- Filtro de categoría de ingrediente -->
                      <div v-if="ingredientCategories.length" class="flex flex-wrap gap-1.5 mb-3">
                        <button
                          type="button"
                          class="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors"
                          :class="ingredientCategoryFilter === null ? 'bg-primary/15 text-primary border-primary/30' : 'border-default text-muted hover:bg-elevated'"
                          @click="ingredientCategoryFilter = null"
                        >
                          Todos
                        </button>
                        <button
                          v-for="cat in ingredientCategories"
                          :key="cat.id"
                          type="button"
                          class="px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors"
                          :class="ingredientCategoryFilter === cat.id ? 'bg-primary/15 text-primary border-primary/30' : 'border-default text-muted hover:bg-elevated'"
                          @click="ingredientCategoryFilter = cat.id"
                        >
                          {{ cat.name }}
                        </button>
                      </div>

                      <!-- Header columnas -->
                      <div v-if="editRows.length" class="grid grid-cols-[1fr_120px_32px] gap-2 px-1 mb-2">
                        <span class="text-xs font-medium text-muted">Ingrediente</span>
                        <span class="text-xs font-medium text-muted">Cantidad</span>
                        <span />
                      </div>

                      <!-- Filas -->
                      <div class="flex flex-col gap-2 mb-3">
                        <div
                          v-for="(row, idx) in editRows"
                          :key="idx"
                          class="grid grid-cols-[1fr_120px_32px] gap-2 items-center"
                        >
                          <select
                            v-model="row.ingredientId"
                            class="w-full h-9 rounded-lg border border-default bg-default px-2.5 text-sm text-default focus:outline-none focus:ring-2 focus:ring-primary/30"
                          >
                            <option :value="null" disabled>
                              Seleccionar ingrediente…
                            </option>
                            <option v-for="opt in getOptionsForRow(row)" :key="opt.value" :value="opt.value">
                              {{ opt.label }}
                            </option>
                          </select>

                          <div class="relative">
                            <input
                              v-model.number="row.quantity"
                              type="number"
                              min="0.001"
                              step="0.001"
                              placeholder="0"
                              class="w-full h-9 rounded-lg border border-default bg-default pl-3 pr-10 text-sm text-default focus:outline-none focus:ring-2 focus:ring-primary/30"
                            >
                            <span
                              v-if="row.ingredientId"
                              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none font-medium"
                            >
                              {{ getUnit(row.ingredientId) }}
                            </span>
                          </div>

                          <button
                            type="button"
                            class="w-8 h-9 flex items-center justify-center rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors"
                            @click="editRows.splice(idx, 1)"
                          >
                            <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <!-- Estado vacío -->
                      <div v-if="!editRows.length" class="flex flex-col items-center py-4 text-muted gap-1.5 mb-3">
                        <UIcon name="i-lucide-clipboard-list" class="w-7 h-7 opacity-25" />
                        <p class="text-xs">
                          Agrega el primer ingrediente de esta receta.
                        </p>
                      </div>

                      <!-- Acciones -->
                      <div class="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          class="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                          @click="editRows.push({ ingredientId: null, quantity: null })"
                        >
                          <UIcon name="i-lucide-plus-circle" class="w-3.5 h-3.5" />
                          Agregar ingrediente
                        </button>

                        <div class="flex items-center gap-2">
                          <UButton
                            size="xs"
                            color="neutral"
                            variant="ghost"
                            @click="cancelEdit"
                          >
                            Cancelar
                          </UButton>
                          <UButton
                            size="xs"
                            color="warning"
                            icon="i-lucide-send"
                            @click="openRequestModal(product.id)"
                          >
                            Solicitar cambio
                          </UButton>
                        </div>
                      </div>
                    </template>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>

  <!-- ── Modal: justificación de cambio de receta ──────────────────────────── -->
  <UModal v-model:open="showRequestModal" title="Solicitar cambio de receta">
    <template #body>
      <div class="flex flex-col gap-4">
        <p class="text-sm text-muted">
          Tu propuesta no se aplica directamente. El admin la revisará y decidirá si aprobarla.
        </p>

        <div class="flex flex-col gap-1.5">
          <label class="text-xs font-semibold text-muted uppercase tracking-wide">¿Por qué propones este cambio?</label>
          <textarea
            v-model="requestJustification"
            rows="3"
            placeholder="Ej: El nuevo proveedor trae piezas más grandes, necesitamos ajustar la cantidad…"
            class="w-full rounded-lg border border-default bg-default px-3 py-2 text-sm text-default focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
          />
        </div>

        <div v-if="requestJustification.trim()" class="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2.5">
          <p class="text-xs font-semibold text-warning mb-1">
            Ingredientes propuestos:
          </p>
          <ul class="text-xs text-muted space-y-0.5">
            <li v-for="row in editRows.filter(r => r.ingredientId && r.quantity)" :key="row.ingredientId ?? undefined">
              • {{ getIngredientName(row.ingredientId) }}: {{ row.quantity }} {{ getUnit(row.ingredientId) }}
            </li>
            <li v-if="!editRows.filter(r => r.ingredientId && r.quantity).length" class="italic">
              Sin ingredientes configurados
            </li>
          </ul>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="showRequestModal = false">
          Cancelar
        </UButton>
        <UButton
          color="warning"
          icon="i-lucide-send"
          :loading="submittingRequest"
          :disabled="!requestJustification.trim()"
          @click="submitRequest"
        >
          Enviar solicitud
        </UButton>
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import type { RecipeRow } from '~/types'

definePageMeta({ layout: 'cook' })

const toast = useToast()

const { useFindAllProducts } = useProducts()
const { useFindAllProductsInventory } = useInventory()
const { useFindAllCategories } = useCategories()
const { useCreateRequest, useFindMyRequests, serializeRecipePayload } = useServiceRequests()

const { data: products, isPending: isPendingProducts } = useFindAllProducts()
const { data: ingredients } = useFindAllProductsInventory()
const { data: allCategories } = useFindAllCategories()
const { data: myRequests } = useFindMyRequests()
const createRequestMutation = useCreateRequest()

/** Solicitudes propias que aún están pendientes */
const pendingMyRequests = computed(() =>
  (myRequests.value ?? []).filter(r => r.status === 'PENDING')
)

// ── Filtros ───────────────────────────────────────────────────────────────────
const search = ref('')
const activeCategoryId = ref<number | null>(null)

/** Solo categorías que tienen al menos 1 producto */
const menuCategories = computed(() => {
  const usedIds = new Set((products.value ?? []).map(p => p.categoryId))
  return (allCategories.value ?? []).filter(c => usedIds.has(c.id))
})

const productsByCategory = (catId: number) =>
  (products.value ?? []).filter(p => p.categoryId === catId)

const visibleProducts = computed(() => {
  const list = activeCategoryId.value === null
    ? (products.value ?? [])
    : productsByCategory(activeCategoryId.value)
  const q = search.value.trim().toLowerCase()
  return q ? list.filter(p => p.name.toLowerCase().includes(q)) : list
})

// ── Stats dashboard ───────────────────────────────────────────────────────────
const totalProducts = computed(() => products.value?.length ?? 0)
const withRecipe = computed(() => productIdsWithRecipe.value.size)
const withoutRecipe = computed(() => totalProducts.value - withRecipe.value)
const completionPct = computed(() =>
  totalProducts.value === 0 ? 0 : Math.round((withRecipe.value / totalProducts.value) * 100)
)

const missingInCategory = (catId: number) =>
  productsByCategory(catId).filter(p => recipeStatus(p.id) === 'none').length

// ── Receta en caché + pre-carga del resumen ──────────────────────────────────
const recipeMap = ref<Record<number, RecipeRow[]>>({})
const productIdsWithRecipe = ref<Set<number>>(new Set())
const summaryLoaded = ref(false)

onMounted(async () => {
  try {
    const { getProductsWithRecipe } = await import('~/api/sdk.gen')
    const res = await getProductsWithRecipe()
    const ids = (res.data as number[] | undefined) ?? []
    productIdsWithRecipe.value = new Set(ids)
  } catch { /* silencioso */ } finally {
    summaryLoaded.value = true
  }
})

/** true = tiene receta confirmada, false = sin receta confirmada, null = aún cargando */
function recipeStatus(productId: number): 'has' | 'none' | 'loading' {
  if (recipeMap.value[productId] !== undefined) {
    return recipeMap.value[productId].length > 0 ? 'has' : 'none'
  }
  if (!summaryLoaded.value) return 'loading'
  return productIdsWithRecipe.value.has(productId) ? 'has' : 'none'
}

// ── Producto abierto / editor ─────────────────────────────────────────────────
const openProductId = ref<number | null>(null)
const loadingRecipeId = ref<number | null>(null)
const editRows = ref<RecipeRow[]>([])

async function toggleProduct(productId: number) {
  if (openProductId.value === productId) {
    cancelEdit()
    return
  }

  openProductId.value = productId
  editRows.value = []

  if (recipeMap.value[productId] !== undefined) {
    editRows.value = recipeMap.value[productId].map(r => ({ ...r }))
    return
  }

  loadingRecipeId.value = productId
  try {
    const { getProductRecipe } = await import('~/api/sdk.gen')
    const res = await getProductRecipe({ path: { productId } })
    const data = (res.data ?? []) as Array<{ ingredientId: number, quantity: number }>
    const rows: RecipeRow[] = data.map(item => ({
      ingredientId: item.ingredientId,
      quantity: item.quantity
    }))
    recipeMap.value[productId] = rows
    editRows.value = rows.map(r => ({ ...r }))
  } catch {
    toast.add({ title: 'Error al cargar la receta', color: 'error' })
    openProductId.value = null
  } finally {
    loadingRecipeId.value = null
  }
}

function cancelEdit() {
  openProductId.value = null
  editRows.value = []
}

// ── Flujo de solicitud de cambio ─────────────────────────────────────────────
const showRequestModal = ref(false)
const requestJustification = ref('')
const submittingRequest = ref(false)
const pendingProductId = ref<number | null>(null)

function openRequestModal(productId: number) {
  pendingProductId.value = productId
  requestJustification.value = ''
  showRequestModal.value = true
}

async function submitRequest() {
  if (!pendingProductId.value || !requestJustification.value.trim()) return
  submittingRequest.value = true
  try {
    await createRequestMutation.mutateAsync({
      type: 'RECIPE_CHANGE',
      entityId: pendingProductId.value,
      payload: serializeRecipePayload(editRows.value),
      justification: requestJustification.value.trim()
    })
    toast.add({ title: 'Solicitud enviada', description: 'El admin la revisará y recibirás el resultado.', color: 'success' })
    showRequestModal.value = false
    cancelEdit()
  } catch {
    toast.add({ title: 'Error al enviar la solicitud', color: 'error' })
  } finally {
    submittingRequest.value = false
  }
}

function getIngredientName(ingredientId: number | null): string {
  if (!ingredientId) return ''
  return ingredients.value?.find(i => i.id === ingredientId)?.name ?? String(ingredientId)
}

// ── Ingredientes + filtro por categoría ──────────────────────────────────────
const ingredientCategoryFilter = ref<number | null>(null)

const ingredientCategories = computed(() => {
  const seen = new Map<number, string>()
  for (const i of (ingredients.value ?? [])) {
    if (i.categoryId && i.categoryName && !seen.has(i.categoryId)) {
      seen.set(i.categoryId, i.categoryName)
    }
  }
  return [...seen.entries()].map(([id, name]) => ({ id, name }))
})

/** Opciones base (todas) para filas con ingrediente ya seleccionado */
const allIngredientOptions = computed(() =>
  (ingredients.value ?? [])
    .filter(i => i.status !== false)
    .map(i => ({ value: i.id, label: `${i.name} (${i.unitary})` }))
)

/** Opciones filtradas por categoría para filas vacías */
const ingredientOptions = computed(() => {
  if (ingredientCategoryFilter.value === null) return allIngredientOptions.value
  return (ingredients.value ?? [])
    .filter(i => i.status !== false && i.categoryId === ingredientCategoryFilter.value)
    .map(i => ({ value: i.id, label: `${i.name} (${i.unitary})` }))
})

/** Retorna opciones correctas según si la fila ya tiene un ingrediente o no */
function getOptionsForRow(row: RecipeRow) {
  return row.ingredientId ? allIngredientOptions.value : ingredientOptions.value
}

function getUnit(ingredientId: number | null): string {
  if (!ingredientId) return ''
  return ingredients.value?.find(i => i.id === ingredientId)?.unitary ?? ''
}
</script>
