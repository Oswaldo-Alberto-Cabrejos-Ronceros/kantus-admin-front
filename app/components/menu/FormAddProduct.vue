<script lang="ts" setup>
import { reactive, ref, watch, computed } from 'vue'
import { productSchema, type ProductRequest } from '~/utils/validations'
import type { Product, Category, ProductInventory, RecipeRow } from '~/types'

const props = defineProps<{
  loading?: boolean
  initialData?: Product
  categories: Category[]
  ingredients?: ProductInventory[]
  /** Si true, la receta se muestra en modo lectura (sin poder editar) */
  recipeReadonly?: boolean
}>()

const emit = defineEmits<{
  submit: [data: ProductRequest]
  edit: [id: number, data: Partial<ProductRequest>, recipe: RecipeRow[]]
  cancel: []
}>()

// ── Datos del producto ───────────────────────────────────────────────────────
const state = reactive<ProductRequest>({
  name: props.initialData?.name ?? '',
  description: props.initialData?.description ?? '',
  price: (props.initialData?.price as number) ?? (undefined as unknown as number),
  categoryId: (props.initialData?.categoryId as number) ?? (undefined as unknown as number)
})

watch(() => props.initialData, (newData) => {
  state.name = newData?.name ?? ''
  state.description = newData?.description ?? ''
  state.price = (newData?.price as number) ?? (undefined as unknown as number)
  state.categoryId = (newData?.categoryId as number) ?? (undefined as unknown as number)
})

const { errorOf, touch, touchAll, validate } = useKantusForm(productSchema, state)

// ── Receta (solo en modo edición) ────────────────────────────────────────────
const isEditing = computed(() => !!props.initialData?.id)
const recipeOpen = ref(false)
const recipeRows = ref<RecipeRow[]>([])
const recipeLoading = ref(false)

const { useFindRecipeByProduct } = useRecipe()
const productId = computed(() => props.initialData?.id ?? null)
const { data: existingRecipe, isFetching: recipeFetching } = useFindRecipeByProduct(productId)

// Sincronizar receta existente cuando carga
watch(existingRecipe, (items) => {
  if (items && items.length > 0) {
    recipeRows.value = items.map(i => ({ ingredientId: i.ingredientId, quantity: i.quantity }))
    recipeOpen.value = true
  }
}, { immediate: true })

// Reiniciar cuando cambia el producto seleccionado
watch(() => props.initialData?.id, () => {
  recipeRows.value = []
  recipeOpen.value = false
})

function addRecipeRow() {
  recipeRows.value.push({ ingredientId: null, quantity: null })
}

function removeRecipeRow(index: number) {
  recipeRows.value.splice(index, 1)
}

// ── Filtro de categoría para ingredientes ─────────────────────────────────────
const ingredientCategoryFilter = ref<number | null>(null)

const ingredientCategories = computed(() => {
  const seen = new Map<number, string>()
  for (const i of (props.ingredients ?? [])) {
    if (i.categoryId && i.categoryName && !seen.has(i.categoryId)) {
      seen.set(i.categoryId, i.categoryName)
    }
  }
  return [...seen.entries()].map(([id, name]) => ({ id, name }))
})

const ingredientOptions = computed(() =>
  (props.ingredients ?? [])
    .filter(i => i.status !== false)
    .filter(i => ingredientCategoryFilter.value === null || i.categoryId === ingredientCategoryFilter.value)
    .map(i => ({ value: i.id, label: `${i.name} (${i.unitary})` }))
)

function getIngredientUnit(ingredientId: number | null): string {
  if (!ingredientId) return ''
  return props.ingredients?.find(i => i.id === ingredientId)?.unitary ?? ''
}

function getIngredientName(ingredientId: number | null): string {
  if (!ingredientId) return '—'
  return props.ingredients?.find(i => i.id === ingredientId)?.name ?? `#${ingredientId}`
}

// ── Submit ───────────────────────────────────────────────────────────────────
function onSubmit() {
  touchAll()
  if (!validate()) return
  if (props.initialData?.id) {
    emit('edit', props.initialData.id, { ...state }, recipeRows.value)
  } else {
    emit('submit', { ...state })
  }
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="onSubmit">
    <!-- Datos del producto -->
    <KantusInput
      v-model="state.name"
      label="Nombre del producto"
      icon="i-lucide-utensils"
      placeholder="Ej. Pollo Entero"
      required
      :error="errorOf('name')"
      @blur="touch('name')"
    />

    <KantusTextarea
      v-model="state.description"
      label="Descripción"
      icon="i-lucide-align-left"
      placeholder="Pollo a la brasa entero con papas y ensalada…"
      :rows="3"
      :maxlength="256"
      required
      :error="errorOf('description')"
      @blur="touch('description')"
    />

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <KantusInput
        v-model="state.price"
        label="Precio (S/)"
        type="number"
        inputmode="decimal"
        icon="i-lucide-circle-dollar-sign"
        :step="0.5"
        :min="0"
        placeholder="0.00"
        required
        :error="errorOf('price')"
        @blur="touch('price')"
      />

      <KantusSelect
        v-model="state.categoryId"
        label="Categoría"
        icon="i-lucide-folder"
        :options="categories"
        value-key="id"
        label-key="name"
        placeholder="Seleccione…"
        required
        :error="errorOf('categoryId')"
        @blur="touch('categoryId')"
      />
    </div>

    <!-- ── Sección Receta (solo en edición) ──────────────────────────────── -->
    <template v-if="isEditing">
      <div class="border border-default rounded-xl overflow-hidden">
        <!-- Header colapsable -->
        <button
          type="button"
          class="w-full flex items-center justify-between px-4 py-3 bg-elevated/50 hover:bg-elevated transition-colors text-left"
          @click="recipeOpen = !recipeOpen"
        >
          <div class="flex items-center gap-2">
            <UIcon name="i-lucide-book-open" class="w-4 h-4 text-primary" />
            <span class="text-sm font-semibold text-highlighted">Receta del producto</span>
            <UBadge
              v-if="recipeRows.filter(r => r.ingredientId).length"
              color="primary"
              variant="subtle"
              size="xs"
            >
              {{ recipeRows.filter(r => r.ingredientId).length }} ingrediente{{ recipeRows.filter(r => r.ingredientId).length !== 1 ? 's' : '' }}
            </UBadge>
            <span v-else class="text-xs text-muted">Sin configurar</span>
          </div>
          <UIcon
            :name="recipeOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            class="w-4 h-4 text-muted transition-transform"
          />
        </button>

        <!-- Contenido de la receta -->
        <div v-if="recipeOpen" class="px-4 py-3 flex flex-col gap-3">
          <!-- Loading -->
          <div v-if="recipeFetching" class="flex items-center gap-2 text-xs text-muted py-2">
            <UIcon name="i-lucide-loader-2" class="w-3.5 h-3.5 animate-spin" />
            Cargando receta…
          </div>

          <!-- Sin ingredientes disponibles -->
          <div v-else-if="!ingredients?.length" class="text-xs text-muted py-2 text-center">
            No hay insumos registrados en el inventario.
            <br>Agrega insumos desde la sección de Inventario primero.
          </div>

          <template v-else>
            <!-- ── Modo lectura (admin) ───────────────────────────────────── -->
            <template v-if="recipeReadonly">
              <div v-if="recipeRows.length" class="flex flex-col gap-1.5">
                <div class="grid grid-cols-[1fr_auto] gap-2 px-1 mb-1">
                  <span class="text-xs font-medium text-muted">Ingrediente</span>
                  <span class="text-xs font-medium text-muted text-right">Cantidad</span>
                </div>
                <div
                  v-for="(row, index) in recipeRows"
                  :key="index"
                  class="flex items-center justify-between px-3 py-2 rounded-lg bg-elevated/50 border border-default/50"
                >
                  <span class="text-xs text-default">
                    {{ getIngredientName(row.ingredientId) }}
                  </span>
                  <span class="text-xs font-semibold tabular-nums text-highlighted">
                    {{ row.quantity }} {{ getIngredientUnit(row.ingredientId) }}
                  </span>
                </div>
              </div>
              <div v-else class="text-center py-3 text-xs text-muted">
                <UIcon name="i-lucide-clipboard-list" class="w-6 h-6 mx-auto mb-1 opacity-30" />
                Este producto no tiene receta configurada aún.
              </div>
              <p class="text-xs text-muted flex items-center gap-1">
                <UIcon name="i-lucide-lock" class="w-3 h-3" />
                Solo el cocinero puede editar la receta.
              </p>
            </template>

            <!-- ── Modo edición (cocinero) ───────────────────────────────── -->
            <template v-else>
              <!-- Filtro de categoría de ingrediente -->
              <div v-if="ingredientCategories.length" class="flex flex-wrap gap-1 mb-1">
                <button
                  type="button"
                  class="px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors"
                  :class="ingredientCategoryFilter === null ? 'bg-primary/15 text-primary border-primary/30' : 'border-default text-muted hover:bg-elevated'"
                  @click="ingredientCategoryFilter = null"
                >
                  Todos
                </button>
                <button
                  v-for="cat in ingredientCategories"
                  :key="cat.id"
                  type="button"
                  class="px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors"
                  :class="ingredientCategoryFilter === cat.id ? 'bg-primary/15 text-primary border-primary/30' : 'border-default text-muted hover:bg-elevated'"
                  @click="ingredientCategoryFilter = cat.id"
                >
                  {{ cat.name }}
                </button>
              </div>

              <div v-if="recipeRows.length" class="flex flex-col gap-2">
                <div class="grid grid-cols-[1fr_100px_28px] gap-2 px-1">
                  <span class="text-xs font-medium text-muted">Ingrediente</span>
                  <span class="text-xs font-medium text-muted">Cantidad</span>
                  <span />
                </div>

                <div
                  v-for="(row, index) in recipeRows"
                  :key="index"
                  class="grid grid-cols-[1fr_100px_28px] gap-2 items-center"
                >
                  <select
                    v-model="row.ingredientId"
                    class="w-full h-8 rounded-lg border border-default bg-default px-2 text-xs text-default focus:outline-none focus:ring-1 focus:ring-primary/50"
                  >
                    <option :value="null" disabled>Seleccionar…</option>
                    <option v-for="opt in ingredientOptions" :key="opt.value" :value="opt.value">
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
                      class="w-full h-8 rounded-lg border border-default bg-default pl-2 pr-8 text-xs text-default focus:outline-none focus:ring-1 focus:ring-primary/50"
                    >
                    <span
                      v-if="row.ingredientId"
                      class="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted pointer-events-none"
                    >
                      {{ getIngredientUnit(row.ingredientId) }}
                    </span>
                  </div>

                  <button
                    type="button"
                    class="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors"
                    @click="removeRecipeRow(index)"
                  >
                    <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div v-else class="text-center py-3 text-xs text-muted">
                <UIcon name="i-lucide-clipboard-list" class="w-6 h-6 mx-auto mb-1 opacity-30" />
                Sin receta configurada todavía.
              </div>

              <button
                type="button"
                class="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors w-fit"
                @click="addRecipeRow"
              >
                <UIcon name="i-lucide-plus-circle" class="w-3.5 h-3.5" />
                Agregar ingrediente
              </button>
            </template>
          </template>
        </div>
      </div>

      <p class="text-xs text-muted -mt-2 px-1">
        <UIcon name="i-lucide-info" class="w-3 h-3 inline mr-1" />
        La receta define qué insumos se descuentan del inventario cada vez que se vende este producto.
      </p>
    </template>

    <!-- Botones -->
    <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-2">
      <button type="button" class="kantus-btn-ghost" @click="$emit('cancel')">
        Cancelar
      </button>
      <button
        v-motion
        :hovered="{ scale: 1.015 }"
        :tapped="{ scale: 0.97 }"
        type="submit"
        :disabled="loading"
        class="kantus-btn-primary shimmer-on-hover"
      >
        <UIcon v-if="loading" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
        <UIcon v-else :name="initialData ? 'i-lucide-save' : 'i-lucide-plus'" class="h-4 w-4" />
        {{ initialData ? 'Guardar cambios' : 'Crear producto' }}
      </button>
    </div>
  </form>
</template>
