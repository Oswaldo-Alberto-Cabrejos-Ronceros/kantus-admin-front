<template>
  <div class="flex flex-col gap-6">
    <!-- Header -->
    <div class="flex justify-between items-center pb-2 border-b border-default">
      <h2 class="text-xl font-bold text-highlighted">
        Tomar Pedido - {{ tableName }}
      </h2>
    </div>

    <!-- Customer Name -->
    <div class="space-y-1">
      <label class="text-sm font-semibold text-muted uppercase tracking-wider block">
        Nombre del Cliente (Opcional)
      </label>
      <UInput
        v-model="customerName"
        placeholder="Nombre del cliente..."
        icon="i-lucide-user"
        class="w-full"
      />
    </div>

    <!-- Product selection -->
    <div class="space-y-3">
      <h3 class="text-sm font-semibold text-muted uppercase tracking-wider">
        Seleccionar Productos
      </h3>

      <!-- Search -->
      <UInput
        v-model="search"
        placeholder="Buscar producto..."
        icon="i-lucide-search"
        class="w-full"
      />

      <!-- Products grouped by category -->
      <div class="max-h-72 overflow-y-auto space-y-3">
        <div v-for="group in groupedProducts" :key="group.categoryId" class="space-y-1.5">
          <p class="sticky top-0 z-10 bg-default/95 backdrop-blur px-1 py-1 text-[11px] font-bold uppercase tracking-wider text-primary/80">
            {{ group.name }}
          </p>
          <div
            v-for="product in group.items"
            :key="product.id"
            class="flex items-center justify-between p-3 rounded-lg bg-elevated/50 hover:bg-elevated transition-colors"
          >
            <div class="flex-1 min-w-0">
              <p class="text-sm font-medium text-highlighted truncate">
                {{ product.name }}
              </p>
              <p class="text-xs">
                <template v-if="hasActivePromotion(product.promotion)">
                  <span class="text-muted line-through mr-1">{{ formatPrice(product.price) }}</span>
                  <span class="font-semibold text-primary">{{ formatPrice(getEffectivePrice(product.price, product.promotion)) }}</span>
                </template>
                <span v-else class="text-muted">{{ formatPrice(product.price) }}</span>
              </p>
            </div>
            <div class="flex items-center gap-2">
              <UButton
                v-if="getItemQuantity(product.id) > 0"
                icon="i-lucide-minus"
                size="xs"
                color="neutral"
                variant="soft"
                :ui="{ base: 'rounded-full' }"
                @click="removeItem(product)"
              />
              <span v-if="getItemQuantity(product.id) > 0" class="text-sm font-semibold w-6 text-center">
                {{ getItemQuantity(product.id) }}
              </span>
              <UButton
                icon="i-lucide-plus"
                size="xs"
                color="primary"
                variant="soft"
                :ui="{ base: 'rounded-full' }"
                @click="addItem(product)"
              />
            </div>
          </div>
        </div>
        <p v-if="!groupedProducts.length" class="py-6 text-center text-sm text-muted">
          Sin productos
        </p>
      </div>
    </div>

    <!-- Selected items summary -->
    <div v-if="selectedItems.length > 0" class="space-y-2">
      <h3 class="text-sm font-semibold text-muted uppercase tracking-wider">
        Resumen del Pedido
      </h3>
      <div
        v-for="item in selectedItems"
        :key="item.productId"
        class="flex items-center justify-between text-sm"
      >
        <span class="text-highlighted">{{ item.quantity }}x {{ item.name }}</span>
        <span class="font-medium text-primary">{{ formatPrice(item.displayPrice * item.quantity) }}</span>
      </div>
    </div>

    <!-- Footer -->
    <div class="flex justify-between items-center border-t border-default pt-4">
      <div class="text-xl font-bold text-highlighted">
        Total: <span class="text-primary">{{ formatPrice(total) }}</span>
      </div>
      <div class="flex gap-3">
        <UButton color="neutral" variant="ghost" @click="$emit('cancel')">
          Cancelar
        </UButton>
        <UButton
          color="primary"
          icon="i-lucide-send"
          :loading="loading"
          :disabled="selectedItems.length === 0"
          @click="handleSubmit"
        >
          Enviar Pedido
        </UButton>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue'
import type { Product } from '~/types'
import type { TakeOrderRequest } from '~/utils/validations'

interface SelectedItem {
  productId: number
  name: string
  quantity: number
  priceUnitary: number // precio base — lo que se envía al backend
  displayPrice: number // precio con oferta — solo para mostrar al mozo
}

const props = defineProps<{
  tableId: number
  tableName: string
  products: Product[]
  loading?: boolean
}>()

const emit = defineEmits<{
  submit: [data: TakeOrderRequest]
  cancel: []
}>()

const search = ref('')
const customerName = ref('')
const selectedItems = ref<SelectedItem[]>([])

const { useFindAllCategories } = useCategories()
const { data: categories } = useFindAllCategories()

const filteredProducts = computed(() => {
  // Oculta productos inactivos o con ingredientes bajo el stock mínimo
  const activeProducts = props.products.filter(p => p.status && p.available !== false)
  if (!search.value) return activeProducts
  return activeProducts.filter(p =>
    p.name.toLowerCase().includes(search.value.toLowerCase())
  )
})

// Agrupados por categoría para encontrar los productos más rápido
const groupedProducts = computed(() => {
  const byCat = new Map<number, Product[]>()
  for (const p of filteredProducts.value) {
    const arr = byCat.get(p.categoryId) ?? []
    arr.push(p)
    byCat.set(p.categoryId, arr)
  }
  const catName = (id: number) => categories.value?.find(c => c.id === id)?.name ?? 'Sin categoría'
  return [...byCat.entries()]
    .map(([categoryId, items]) => ({ categoryId, name: catName(categoryId), items }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

const total = computed(() =>
  selectedItems.value.reduce((sum, item) => sum + item.displayPrice * item.quantity, 0)
)

function getItemQuantity(productId: number): number {
  return selectedItems.value.find(i => i.productId === productId)?.quantity || 0
}

function addItem(product: Product) {
  const existing = selectedItems.value.find(i => i.productId === product.id)
  if (existing) {
    existing.quantity++
  } else {
    selectedItems.value.push({
      productId: product.id,
      name: product.name,
      quantity: 1,
      priceUnitary: product.price,
      displayPrice: getEffectivePrice(product.price, product.promotion)
    })
  }
}

function removeItem(product: Product) {
  const existing = selectedItems.value.find(i => i.productId === product.id)
  if (existing) {
    existing.quantity--
    if (existing.quantity <= 0) {
      selectedItems.value = selectedItems.value.filter(i => i.productId !== product.id)
    }
  }
}

function handleSubmit() {
  // Se envía el precio base (priceUnitary); el backend aplica la oferta al cobrar.
  emit('submit', {
    tableId: props.tableId,
    customerName: customerName.value || undefined,
    products: selectedItems.value.map(({ productId, name, quantity, priceUnitary }) => ({
      productId,
      name,
      quantity,
      priceUnitary
    }))
  })
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value)
}
</script>
