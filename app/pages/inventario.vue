<template>
  <UDashboardPanel id="inventario">
    <template #header>
      <UDashboardNavbar title="Inventario" :ui="{ right: 'gap-2' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #right>
          <UButton
            icon="i-lucide-folder-plus"
            color="neutral"
            variant="outline"
            size="sm"
            @click="isCategoryModalOpen = true"
          >
            Categoría
          </UButton>
          <UButton
            icon="i-lucide-package-plus"
            color="neutral"
            variant="outline"
            size="sm"
            @click="isProductModalOpen = true"
          >
            Insumo
          </UButton>
          <UButton
            icon="i-lucide-plus"
            color="primary"
            size="sm"
            @click="isMovementModalOpen = true"
          >
            Movimiento
          </UButton>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="flex flex-col h-full">
        <!-- Alertas -->
        <div class="shrink-0 px-4 pt-3">
          <InventoryAlerts :products="products || []" />
        </div>

        <!-- Tabs principales -->
        <UTabs :items="tabItems" class="flex-1 flex flex-col min-h-0 px-4 pt-2">
          <!-- ── Tab Stock ────────────────────────────────────────────────── -->
          <template #stock>
            <div class="flex h-full min-h-0 gap-0 -mx-4 border-t border-default mt-3">
              <!-- Sidebar categorías (desktop) -->
              <aside class="hidden md:flex flex-col w-52 shrink-0 border-r border-default py-3 px-2 gap-0.5 overflow-y-auto">
                <p class="text-xs font-semibold text-muted uppercase tracking-wider px-2 mb-2">
                  Categorías
                </p>

                <button
                  class="flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left"
                  :class="activeCategoryId === null ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-elevated hover:text-default'"
                  @click="activeCategoryId = null"
                >
                  <span class="flex items-center gap-2">
                    <UIcon name="i-lucide-layers" class="w-3.5 h-3.5 shrink-0" />
                    Todos
                  </span>
                  <span class="text-xs font-semibold tabular-nums">{{ products?.length ?? 0 }}</span>
                </button>

                <button
                  v-for="cat in categories"
                  :key="cat.id"
                  class="flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left"
                  :class="activeCategoryId === cat.id ? 'bg-primary/10 text-primary' : 'text-muted hover:bg-elevated hover:text-default'"
                  @click="activeCategoryId = cat.id"
                >
                  <span class="flex items-center gap-2 min-w-0">
                    <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="cat.status ? 'bg-success' : 'bg-neutral-500'" />
                    <span class="truncate text-xs">{{ cat.name }}</span>
                  </span>
                  <span class="text-xs font-semibold tabular-nums shrink-0 ml-1">
                    {{ getByCategory(cat.id).length }}
                  </span>
                </button>
              </aside>

              <!-- Contenido principal -->
              <div class="flex-1 flex flex-col min-w-0 min-h-0">
                <!-- Tabs categoría móvil -->
                <div class="md:hidden flex gap-1.5 px-4 py-2 overflow-x-auto scrollbar-none border-b border-default shrink-0">
                  <button
                    class="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    :class="activeCategoryId === null ? 'bg-primary text-white' : 'text-muted hover:bg-elevated'"
                    @click="activeCategoryId = null"
                  >
                    Todos <span class="opacity-70">{{ products?.length ?? 0 }}</span>
                  </button>
                  <button
                    v-for="cat in categories"
                    :key="cat.id"
                    class="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    :class="activeCategoryId === cat.id ? 'bg-primary text-white' : 'text-muted hover:bg-elevated'"
                    @click="activeCategoryId = cat.id"
                  >
                    {{ cat.name }} <span class="opacity-70">{{ getByCategory(cat.id).length }}</span>
                  </button>
                </div>

                <!-- Toolbar: título + buscador -->
                <div class="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 border-b border-default/50">
                  <div class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-highlighted">
                      {{ activeCategory?.name ?? 'Todos los insumos' }}
                    </span>
                    <span class="text-xs text-muted tabular-nums">{{ visibleProducts.length }}</span>
                    <!-- Badge de alertas de stock bajo en la categoría activa -->
                    <UBadge
                      v-if="visibleLowStockCount > 0"
                      color="warning"
                      variant="subtle"
                      size="xs"
                    >
                      {{ visibleLowStockCount }} bajo stock
                    </UBadge>
                  </div>
                  <UInput
                    v-model="search"
                    icon="i-lucide-search"
                    placeholder="Buscar insumo…"
                    size="sm"
                    class="w-40 md:w-52 shrink-0"
                  />
                </div>

                <!-- Tabla de stock -->
                <div class="flex-1 overflow-auto">
                  <div v-if="isPendingProducts" class="flex items-center justify-center gap-2 text-muted text-sm py-16">
                    <UIcon name="i-lucide-loader-circle" class="w-4 h-4 animate-spin" />
                    Cargando inventario…
                  </div>

                  <div v-else-if="!visibleProducts.length" class="flex flex-col items-center justify-center py-20 text-muted gap-3">
                    <UIcon name="i-lucide-package-x" class="w-10 h-10 opacity-25" />
                    <p class="text-sm">
                      Sin insumos
                    </p>
                    <p v-if="search" class="text-xs">
                      Prueba otro término de búsqueda
                    </p>
                  </div>

                  <table v-else class="w-full text-sm border-collapse min-w-[640px]">
                    <thead class="sticky top-0 z-10 bg-elevated/90 backdrop-blur-sm">
                      <tr>
                        <th class="text-left px-4 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default">
                          Insumo
                        </th>
                        <th class="text-left px-3 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default hidden md:table-cell">
                          Categoría
                        </th>
                        <th class="text-right px-3 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default">
                          Stock actual
                        </th>
                        <th class="text-right px-3 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default hidden sm:table-cell">
                          Mínimo
                        </th>
                        <th class="text-left px-3 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default hidden lg:table-cell">
                          Vencimiento
                        </th>
                        <th class="text-center px-3 py-2.5 text-xs font-semibold text-muted uppercase tracking-wider border-b border-default">
                          Estado
                        </th>
                        <th class="px-3 py-2.5 border-b border-default w-10" />
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="p in visibleProducts"
                        :key="p.id"
                        class="group hover:bg-elevated/40 transition-colors border-b border-default/50 last:border-0"
                      >
                        <!-- Nombre + badge bajo stock -->
                        <td class="px-4 py-2.5">
                          <div class="flex items-center gap-2">
                            <div
                              class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              :class="p.stockBajo ? 'bg-warning/10' : 'bg-primary/5'"
                            >
                              <UIcon
                                :name="p.stockBajo ? 'i-lucide-alert-triangle' : 'i-lucide-package'"
                                class="w-3.5 h-3.5"
                                :class="p.stockBajo ? 'text-warning' : 'text-primary/60'"
                              />
                            </div>
                            <div>
                              <p class="font-medium text-highlighted text-sm leading-tight">
                                {{ p.name }}
                              </p>
                              <p class="text-xs text-muted md:hidden">
                                {{ p.categoryName }}
                              </p>
                            </div>
                          </div>
                        </td>

                        <!-- Categoría (desktop) -->
                        <td class="px-3 py-2.5 text-xs text-muted hidden md:table-cell">
                          {{ p.categoryName }}
                        </td>

                        <!-- Stock actual -->
                        <td class="px-3 py-2.5 text-right">
                          <span
                            class="font-bold tabular-nums"
                            :class="p.stockBajo ? 'text-warning' : 'text-highlighted'"
                          >
                            {{ p.cantidad }}
                          </span>
                          <span class="text-xs text-muted ml-1">{{ p.unitary }}</span>
                        </td>

                        <!-- Mínimo -->
                        <td class="px-3 py-2.5 text-right text-xs text-muted tabular-nums hidden sm:table-cell">
                          {{ p.stockMinimo }} {{ p.unitary }}
                        </td>

                        <!-- Vencimiento -->
                        <td class="px-3 py-2.5 hidden lg:table-cell">
                          <template v-if="p.fechaVencimiento">
                            <span
                              class="text-xs font-medium"
                              :class="expiryClass(p.fechaVencimiento)"
                            >
                              {{ formatDate(p.fechaVencimiento) }}
                              <span v-if="getDaysUntilExpiry(p.fechaVencimiento) <= 7 && getDaysUntilExpiry(p.fechaVencimiento) >= 0">
                                ({{ getDaysUntilExpiry(p.fechaVencimiento) }}d)
                              </span>
                              <span v-else-if="getDaysUntilExpiry(p.fechaVencimiento) < 0">(vencido)</span>
                            </span>
                          </template>
                          <span v-else class="text-xs text-muted">—</span>
                        </td>

                        <!-- Estado -->
                        <td class="px-3 py-2.5 text-center">
                          <UBadge
                            :color="p.status ? 'success' : 'neutral'"
                            variant="subtle"
                            size="xs"
                          >
                            {{ p.status ? 'Activo' : 'Inactivo' }}
                          </UBadge>
                        </td>

                        <!-- Acciones -->
                        <td class="px-3 py-2.5 text-center w-16">
                          <div class="flex items-center justify-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              class="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                              title="Editar"
                              @click="openEditProduct(p)"
                            >
                              <UIcon name="i-lucide-pencil" class="w-3.5 h-3.5" />
                            </button>
                            <UDropdownMenu
                              :items="productMenuItems(p)"
                              :content="{ side: 'bottom', align: 'end', sideOffset: 4 }"
                              :ui="{ content: 'min-w-[11rem] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 duration-100' }"
                            >
                              <button class="w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-default hover:bg-elevated transition-colors">
                                <UIcon name="i-lucide-ellipsis" class="w-4 h-4" />
                              </button>
                            </UDropdownMenu>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </template>

          <!-- ── Tab Reposición ─────────────────────────────────────────────── -->
          <template #reposicion>
            <div class="mt-3">
              <!-- Todo OK -->
              <div v-if="!reposicionBySupplier.length" class="flex flex-col items-center justify-center py-20 text-muted gap-3">
                <div class="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center">
                  <UIcon name="i-lucide-circle-check" class="w-7 h-7 text-success" />
                </div>
                <p class="text-sm font-medium text-success">
                  Todo el stock está sobre el mínimo
                </p>
                <p class="text-xs text-muted">
                  No hay insumos que reponer por ahora.
                </p>
              </div>

              <template v-else>
                <p class="text-xs text-muted mb-4">
                  {{ reposicionBySupplier.reduce((acc, s) => acc + s.items.length, 0) }} insumos bajo mínimo ·
                  {{ reposicionBySupplier.length }} proveedor{{ reposicionBySupplier.length !== 1 ? 'es' : '' }} a contactar
                </p>

                <div class="flex flex-col gap-4">
                  <div
                    v-for="group in reposicionBySupplier"
                    :key="group.supplierName ?? 'sin'"
                    class="rounded-xl border border-default overflow-hidden"
                  >
                    <!-- Header proveedor -->
                    <div class="flex items-center justify-between px-4 py-3 bg-elevated/50 border-b border-default">
                      <div class="flex items-center gap-3">
                        <div class="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <UIcon name="i-lucide-truck" class="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p v-if="group.supplierName" class="text-sm font-bold text-highlighted">
                            {{ group.supplierName }}
                          </p>
                          <p v-else class="text-sm font-bold text-warning">
                            Sin proveedor asignado
                          </p>
                          <p class="text-xs text-muted">
                            {{ group.items.length }} insumo{{ group.items.length !== 1 ? 's' : '' }} a reponer
                          </p>
                        </div>
                      </div>
                      <!-- Info de contacto del proveedor -->
                      <div v-if="group.supplierName" class="hidden sm:flex items-center gap-3 text-xs text-muted">
                        <span v-if="getSupplierPhone(group.supplierName)" class="flex items-center gap-1">
                          <UIcon name="i-lucide-phone" class="w-3 h-3" />
                          {{ getSupplierPhone(group.supplierName) }}
                        </span>
                        <span v-if="getSupplierEmail(group.supplierName)" class="flex items-center gap-1">
                          <UIcon name="i-lucide-mail" class="w-3 h-3" />
                          {{ getSupplierEmail(group.supplierName) }}
                        </span>
                      </div>
                    </div>

                    <!-- Tabla de insumos -->
                    <table class="w-full text-sm">
                      <thead class="bg-elevated/20">
                        <tr>
                          <th class="text-left px-4 py-2 text-xs font-semibold text-muted">
                            Insumo
                          </th>
                          <th class="text-right px-4 py-2 text-xs font-semibold text-muted">
                            Stock actual
                          </th>
                          <th class="text-right px-4 py-2 text-xs font-semibold text-muted">
                            Stock mínimo
                          </th>
                          <th class="text-right px-4 py-2 text-xs font-semibold text-error">
                            Faltan
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="item in group.items"
                          :key="item.id"
                          class="border-t border-default/50 hover:bg-elevated/20 transition-colors"
                        >
                          <td class="px-4 py-2.5 font-medium text-highlighted">
                            {{ item.name }}
                          </td>
                          <td class="px-4 py-2.5 text-right tabular-nums text-warning font-semibold">
                            {{ item.cantidad }} {{ item.unitary }}
                          </td>
                          <td class="px-4 py-2.5 text-right tabular-nums text-muted">
                            {{ item.stockMinimo }} {{ item.unitary }}
                          </td>
                          <td class="px-4 py-2.5 text-right tabular-nums text-error font-bold">
                            {{ (Number(item.stockMinimo) - Number(item.cantidad)).toFixed(2).replace(/\.?0+$/, '') }} {{ item.unitary }}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </template>
            </div>
          </template>

          <!-- ── Tab Movimientos ──────────────────────────────────────────── -->
          <template #movimientos>
            <div class="flex flex-col gap-3 mt-3">
              <!-- Toolbar: toggle vista + filtro tipo -->
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-1 p-0.5 rounded-lg bg-elevated border border-default">
                  <button
                    class="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors"
                    :class="movView === 'grouped' ? 'bg-default shadow text-highlighted' : 'text-muted hover:text-default'"
                    @click="movView = 'grouped'"
                  >
                    <UIcon name="i-lucide-bar-chart-3" class="w-3.5 h-3.5 mr-1 inline" />
                    Resumen diario
                  </button>
                  <button
                    class="px-3 py-1.5 rounded-md text-xs font-semibold transition-colors"
                    :class="movView === 'detail' ? 'bg-default shadow text-highlighted' : 'text-muted hover:text-default'"
                    @click="movView = 'detail'"
                  >
                    <UIcon name="i-lucide-list" class="w-3.5 h-3.5 mr-1 inline" />
                    Detalle
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <select
                    v-model="movTypeFilter"
                    class="h-8 rounded-lg border border-default bg-default px-2 text-xs text-default focus:outline-none"
                  >
                    <option value="">
                      Todos los tipos
                    </option>
                    <option value="ENTRADA">
                      Entradas
                    </option>
                    <option value="SALIDA_VENTA">
                      Ventas
                    </option>
                    <option value="MERMA">
                      Mermas
                    </option>
                    <option value="SALIDA">
                      Salidas manuales
                    </option>
                  </select>
                  <UInput
                    v-model="movSearch"
                    icon="i-lucide-search"
                    placeholder="Buscar insumo…"
                    size="sm"
                    class="w-40"
                  />
                </div>
              </div>

              <!-- Vista agrupada por día + producto -->
              <div v-if="movView === 'grouped'" class="overflow-auto">
                <div v-if="!groupedMovements.length" class="text-center py-12 text-muted text-sm">
                  Sin movimientos registrados.
                </div>
                <template v-else>
                  <div v-for="day in groupedMovements" :key="day.date" class="mb-4">
                    <!-- Header del día -->
                    <div class="flex items-center gap-2 px-1 py-1.5 mb-2">
                      <UIcon name="i-lucide-calendar" class="w-3.5 h-3.5 text-muted" />
                      <span class="text-xs font-bold text-muted uppercase tracking-wide">{{ day.date }}</span>
                      <span class="text-xs text-muted">· {{ day.rows.length }} insumo{{ day.rows.length !== 1 ? 's' : '' }}</span>
                    </div>

                    <table class="w-full text-sm border-collapse min-w-[560px]">
                      <thead>
                        <tr class="bg-elevated/50">
                          <th class="text-left px-3 py-2 text-xs font-semibold text-muted border-y border-default first:border-l last:border-r first:rounded-l-lg last:rounded-r-lg">
                            Insumo
                          </th>
                          <th class="text-right px-3 py-2 text-xs font-semibold text-success border-y border-default">
                            + Entradas
                          </th>
                          <th class="text-right px-3 py-2 text-xs font-semibold text-error border-y border-default">
                            − Ventas
                          </th>
                          <th class="text-right px-3 py-2 text-xs font-semibold text-warning border-y border-default">
                            ⚠ Mermas
                          </th>
                          <th class="text-right px-3 py-2 text-xs font-semibold text-muted border-y border-default last:border-r last:rounded-r-lg">
                            Neto
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="row in day.rows"
                          :key="row.productName"
                          class="border-b border-default/50 last:border-0 hover:bg-elevated/30 transition-colors"
                        >
                          <td class="px-3 py-2.5 font-medium text-highlighted">
                            {{ row.productName }}
                          </td>
                          <td class="px-3 py-2.5 text-right tabular-nums text-success">
                            <span v-if="row.entradas > 0">+{{ row.entradas }} <span class="text-xs font-normal opacity-60">{{ row.unit }}</span></span>
                            <span v-else class="text-muted">—</span>
                          </td>
                          <td class="px-3 py-2.5 text-right tabular-nums text-error">
                            <span v-if="row.ventas > 0">−{{ row.ventas }} <span class="text-xs font-normal opacity-60">{{ row.unit }}</span></span>
                            <span v-else class="text-muted">—</span>
                          </td>
                          <td class="px-3 py-2.5 text-right tabular-nums text-warning">
                            <span v-if="row.mermas > 0">−{{ row.mermas }} <span class="text-xs font-normal opacity-60">{{ row.unit }}</span></span>
                            <span v-else class="text-muted">—</span>
                          </td>
                          <td
                            class="px-3 py-2.5 text-right tabular-nums font-bold"
                            :class="row.neto >= 0 ? 'text-success' : 'text-error'"
                          >
                            {{ row.neto >= 0 ? '+' : '' }}{{ row.neto.toFixed(3).replace(/\.?0+$/, '') }}
                            <span class="text-xs font-normal opacity-60">{{ row.unit }}</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </template>
              </div>

              <!-- Vista detalle (filas individuales) -->
              <div v-else class="overflow-auto">
                <UTable
                  class="min-w-[640px]"
                  :data="filteredMovements"
                  :columns="movementColumns"
                  :loading="isPendingMovements"
                  :ui="tableUi"
                />
              </div>
            </div>
          </template>

          <!-- ── Tab Categorías ──────────────────────────────────────────── -->
          <template #categorias>
            <div class="overflow-auto mt-3">
              <UTable
                class="min-w-[480px]"
                :data="categories || []"
                :columns="categoryColumns"
                :ui="tableUi"
              />
            </div>
          </template>

          <!-- ── Tab Proveedores ─────────────────────────────────────────── -->
          <template #proveedores>
            <div class="flex justify-end mb-3 mt-3">
              <UButton
                icon="i-lucide-truck"
                color="neutral"
                variant="outline"
                size="sm"
                @click="isSupplierModalOpen = true"
              >
                Agregar proveedor
              </UButton>
            </div>
            <div class="overflow-auto">
              <UTable
                class="min-w-[640px]"
                :data="suppliers || []"
                :columns="supplierColumns"
                :ui="tableUi"
              />
            </div>
          </template>

          <!-- ── Tab Reportes ────────────────────────────────────────────── -->
          <template #reportes>
            <div class="mt-3 space-y-5">
              <!-- Toolbar: periodo + exportar -->
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-sm font-medium text-muted">Periodo:</span>
                  <div class="flex gap-1">
                    <UButton
                      v-for="p in reportPeriods"
                      :key="p.value"
                      size="xs"
                      :variant="reportPeriod === p.value ? 'solid' : 'soft'"
                      @click="reportPeriod = p.value"
                    >
                      {{ p.label }}
                    </UButton>
                  </div>
                </div>
                <UButton
                  v-if="report"
                  size="sm"
                  color="success"
                  variant="outline"
                  icon="i-lucide-file-spreadsheet"
                  :loading="isExporting"
                  @click="exportReportToExcel"
                >
                  Exportar Excel
                </UButton>
              </div>

              <!-- Stats principales -->
              <div v-if="report" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold text-primary">
                    {{ report.totalProducts }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Insumos activos
                  </p>
                </div>
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold text-success">
                    {{ report.cantidadEntradas }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Unid. ingresadas
                  </p>
                </div>
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold text-error">
                    {{ report.cantidadSalidas }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Unid. retiradas
                  </p>
                </div>
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold text-warning">
                    {{ report.cantidadMermas }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Unid. en merma
                  </p>
                </div>
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold" :class="report.expiringCount > 0 ? 'text-warning' : 'text-success'">
                    {{ report.expiringCount }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Por vencer
                  </p>
                </div>
                <div class="rounded-xl border border-default p-3 text-center">
                  <p class="text-xl font-bold" :class="report.lowStockCount > 0 ? 'text-warning' : 'text-success'">
                    {{ report.lowStockCount }}
                  </p>
                  <p class="text-xs text-muted mt-0.5">
                    Bajo stock
                  </p>
                </div>
              </div>

              <!-- Por categoría -->
              <div v-if="report?.byCategory?.length">
                <h4 class="text-xs font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <UIcon name="i-lucide-folder" class="w-3.5 h-3.5" /> Movimientos por categoría
                </h4>
                <div class="overflow-auto rounded-xl border border-default">
                  <table class="w-full text-sm">
                    <thead class="bg-elevated/50">
                      <tr>
                        <th class="text-left px-4 py-2 text-xs font-semibold text-muted">
                          Categoría
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-success">
                          Entradas
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-error">
                          Salidas
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-warning">
                          Mermas
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-warning">
                          Cant. merma
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="cat in report.byCategory" :key="cat.categoryName" class="border-t border-default/50 hover:bg-elevated/20">
                        <td class="px-4 py-2.5 font-medium">
                          {{ cat.categoryName }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-success">
                          {{ cat.totalEntradas }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-error">
                          {{ cat.totalSalidas }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-warning">
                          {{ cat.totalMermas }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-warning font-medium">
                          {{ cat.cantidadMermas }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- Por proveedor -->
              <div v-if="report?.bySupplier?.length">
                <h4 class="text-xs font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <UIcon name="i-lucide-truck" class="w-3.5 h-3.5" /> Compras por proveedor
                </h4>
                <div class="overflow-auto rounded-xl border border-default">
                  <table class="w-full text-sm">
                    <thead class="bg-elevated/50">
                      <tr>
                        <th class="text-left px-4 py-2 text-xs font-semibold text-muted">
                          Proveedor
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-muted">
                          N° entradas
                        </th>
                        <th class="text-right px-4 py-2 text-xs font-semibold text-success">
                          Cant. recibida
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="sup in report.bySupplier" :key="sup.supplierName" class="border-t border-default/50 hover:bg-elevated/20">
                        <td class="px-4 py-2.5 font-medium">
                          {{ sup.supplierName }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-muted">
                          {{ sup.totalEntradas }}
                        </td>
                        <td class="px-4 py-2.5 text-right tabular-nums text-success font-semibold">
                          {{ sup.cantidadEntradas }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- Top movimientos -->
              <div v-if="report?.topMovements?.length">
                <h4 class="text-xs font-bold text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <UIcon name="i-lucide-trending-up" class="w-3.5 h-3.5" /> Top insumos con más movimiento
                </h4>
                <UTable
                  class="min-w-[480px]"
                  :data="report.topMovements"
                  :columns="topMovementColumns"
                  :ui="tableUi"
                />
              </div>

              <p v-if="report" class="text-xs text-muted text-right">
                Periodo: {{ formatDate(report.startDate) }} — {{ formatDate(report.endDate) }}
              </p>
            </div>
          </template>
        </UTabs>
      </div>
    </template>
  </UDashboardPanel>

  <!-- Modales -->
  <UModal v-model:open="isCategoryModalOpen" title="Categoría de inventario">
    <template #body>
      <InventoryFormAddCategoryInventory
        :loading="isSubmitting"
        @submit="handleCreateCategory"
        @cancel="isCategoryModalOpen = false"
      />
    </template>
  </UModal>

  <UModal v-model:open="isProductModalOpen" title="Agregar insumo">
    <template #body>
      <InventoryFormAddProductInventory
        :categories="categories || []"
        :suppliers="suppliers || []"
        :loading="isSubmitting"
        @submit="handleCreateProduct"
        @cancel="isProductModalOpen = false"
      />
    </template>
  </UModal>

  <UModal v-model:open="isSupplierModalOpen" title="Proveedor">
    <template #body>
      <InventoryFormAddSupplier
        :loading="isSubmitting"
        @submit="handleCreateSupplier"
        @cancel="isSupplierModalOpen = false"
      />
    </template>
  </UModal>

  <UModal v-model:open="isMovementModalOpen" title="Registrar movimiento">
    <template #body>
      <InventoryFormAddMovement
        :products="products || []"
        :loading="isSubmitting"
        :initial-product-id="movementInitialProductId"
        :initial-tipo="movementInitialProductId ? 'ENTRADA' : undefined"
        @submit="handleCreateMovement"
        @cancel="closeMovementModal"
      />
    </template>
  </UModal>

  <!-- Modal merma -->
  <UModal v-model:open="isMermaModalOpen" title="Registrar merma">
    <template #body>
      <div class="flex flex-col gap-4">
        <div class="flex items-center gap-3 p-3 rounded-lg bg-warning/10 border border-warning/20">
          <UIcon name="i-lucide-alert-triangle" class="w-5 h-5 text-warning shrink-0" />
          <div>
            <p class="text-sm font-semibold">
              {{ mermaProduct?.name }}
            </p>
            <p class="text-xs text-muted">
              Stock actual: {{ mermaProduct?.cantidad }} {{ mermaProduct?.unitary }}
            </p>
          </div>
        </div>

        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <label class="text-sm font-medium text-default">Cantidad perdida *</label>
            <div class="flex items-center gap-2">
              <input
                v-model.number="mermaForm.cantidad"
                type="number"
                min="0.001"
                step="0.001"
                placeholder="0"
                class="flex-1 h-9 rounded-lg border border-default bg-default px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
              <span class="text-sm text-muted font-medium">{{ mermaProduct?.unitary }}</span>
            </div>
          </div>

          <div class="flex flex-col gap-1">
            <label class="text-sm font-medium text-default">Motivo *</label>
            <textarea
              v-model="mermaForm.razon"
              rows="2"
              placeholder="Ej: Pollo vencido antes de tiempo"
              class="w-full rounded-lg border border-default bg-default px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="isMermaModalOpen = false">
            Cancelar
          </UButton>
          <UButton
            color="warning"
            icon="i-lucide-trash-2"
            :loading="isSubmitting"
            :disabled="!mermaForm.cantidad || !mermaForm.razon"
            @click="handleMerma"
          >
            Registrar merma
          </UButton>
        </div>
      </div>
    </template>
  </UModal>

  <!-- Overlay exportando Excel -->
  <Teleport to="body">
    <div v-if="isExporting" class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div class="bg-default rounded-2xl px-10 py-8 flex flex-col items-center gap-4 shadow-2xl border border-default">
        <div class="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center">
          <UIcon name="i-lucide-file-spreadsheet" class="w-7 h-7 text-success animate-pulse" />
        </div>
        <div class="text-center">
          <p class="text-sm font-bold text-highlighted">
            Generando reporte Excel…
          </p>
          <p class="text-xs text-muted mt-1">
            Aplicando formato profesional
          </p>
        </div>
        <UIcon name="i-lucide-loader-circle" class="w-5 h-5 text-muted animate-spin" />
      </div>
    </div>
  </Teleport>

  <!-- Modal editar insumo -->
  <UModal v-model:open="isEditProductModalOpen" title="Editar insumo">
    <template #body>
      <InventoryFormAddProductInventory
        v-if="editingProduct"
        :categories="categories || []"
        :suppliers="suppliers || []"
        :loading="isSubmitting"
        :initial-data="{
          name: editingProduct.name,
          description: editingProduct.description,
          categoryId: editingProduct.categoryId,
          unitary: editingProduct.unitary,
          cantidad: editingProduct.cantidad,
          stockMinimo: editingProduct.stockMinimo,
          fechaVencimiento: editingProduct.fechaVencimiento as string | undefined,
          supplierId: editingProduct.supplierId
        }"
        @submit="handleUpdateProduct"
        @cancel="isEditProductModalOpen = false; editingProduct = null"
      />
    </template>
  </UModal>

  <!-- Modal editar categoría -->
  <UModal v-model:open="isEditCategoryModalOpen" title="Editar categoría">
    <template #body>
      <InventoryFormAddCategoryInventory
        v-if="editingCategory"
        :loading="isSubmitting"
        :initial-data="{ name: editingCategory.name, description: editingCategory.description }"
        @submit="handleUpdateCategory"
        @cancel="isEditCategoryModalOpen = false; editingCategory = null"
      />
    </template>
  </UModal>

  <!-- Modal editar proveedor -->
  <UModal v-model:open="isEditSupplierModalOpen" title="Editar proveedor">
    <template #body>
      <InventoryFormAddSupplier
        v-if="editingSupplier"
        :loading="isSubmitting"
        :initial-data="{
          nombre: editingSupplier.nombre,
          ruc: editingSupplier.ruc,
          contacto: editingSupplier.contacto,
          email: editingSupplier.email,
          telefono: editingSupplier.telefono
        }"
        @submit="handleUpdateSupplier"
        @cancel="isEditSupplierModalOpen = false; editingSupplier = null"
      />
    </template>
  </UModal>

  <!-- Modal confirmar eliminación -->
  <UModal v-model:open="isDeleteConfirmOpen" title="Confirmar eliminación">
    <template #body>
      <div class="flex flex-col gap-4">
        <div class="flex items-start gap-3 p-3 rounded-lg bg-error/10 border border-error/20">
          <UIcon name="i-lucide-triangle-alert" class="w-5 h-5 text-error shrink-0 mt-0.5" />
          <div>
            <p class="text-sm font-semibold text-error">
              ¿Eliminar "{{ deleteTarget?.name }}"?
            </p>
            <p class="text-xs text-muted mt-1">
              Esta acción es permanente y no se puede deshacer.
            </p>
            <p v-if="deleteTarget?.type === 'product'" class="text-xs text-warning mt-1">
              Solo es posible si el insumo no tiene movimientos registrados.
            </p>
            <p v-else class="text-xs text-warning mt-1">
              Solo es posible si no tiene insumos asignados.
            </p>
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" @click="isDeleteConfirmOpen = false">
            Cancelar
          </UButton>
          <UButton
            color="error"
            icon="i-lucide-trash-2"
            :loading="isSubmitting"
            @click="handleDelete"
          >
            Eliminar
          </UButton>
        </div>
      </div>
    </template>
  </UModal>

  <!-- Mobile FAB -->
  <KantusFabSpeedDial
    :actions="[
      { key: 'movement', label: 'Movimiento', icon: 'i-lucide-arrow-left-right', color: 'primary', onClick: () => { isMovementModalOpen = true } },
      { key: 'product', label: 'Insumo', icon: 'i-lucide-package-plus', color: 'success', onClick: () => { isProductModalOpen = true } },
      { key: 'category', label: 'Categoría', icon: 'i-lucide-folder-plus', color: 'info', onClick: () => { isCategoryModalOpen = true } },
      { key: 'supplier', label: 'Proveedor', icon: 'i-lucide-truck', color: 'warning', onClick: () => { isSupplierModalOpen = true } }
    ]"
  />
</template>

<script lang="ts" setup>
import { h, resolveComponent, computed, ref } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type ExcelJS from 'exceljs'
import type { ProductInventory, MovementInventory, CategoryInventory, Supplier, InventoryReport, InventoryReportMovementSummary, InventoryReportCategorySummary, InventoryReportSupplierSummary } from '~/types'
import type { MovementInventoryRequest, ProductInventoryRequest, CategoryInventoryRequest, SupplierRequest } from '~/utils/validations'
import { client } from '~/api/client.gen'

definePageMeta({ layout: 'admin' })

const UBadge = resolveComponent('UBadge')
const toast = useToast()

const {
  useFindAllProductsInventory,
  useFindAllMovementsInventory,
  useFindAllCategoriesInventory,
  useAddMovement,
  useCreateProductInventory,
  useCreateCategoryInventory,
  useUpdateProductInventory,
  useUpdateCategoryInventory,
  useDeleteProductInventory,
  useDeleteCategoryInventory,
  useInventoryReport
} = useInventory()

const { useFindAllSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } = useSuppliers()

const { data: products, isPending: isPendingProducts } = useFindAllProductsInventory()
const { data: movements, isPending: isPendingMovements } = useFindAllMovementsInventory()
const { data: categories } = useFindAllCategoriesInventory()
const { data: suppliers } = useFindAllSuppliers()

const reportPeriod = ref('weekly')
const { data: report } = useInventoryReport(reportPeriod)

const addMovementMutation = useAddMovement()
const createProductInventoryMutation = useCreateProductInventory()
const createCategoryInventoryMutation = useCreateCategoryInventory()
const createSupplierMutation = useCreateSupplier()
const updateProductMutation = useUpdateProductInventory()
const updateCategoryMutation = useUpdateCategoryInventory()
const updateSupplierMutation = useUpdateSupplier()
const deleteProductMutation = useDeleteProductInventory()
const deleteCategoryMutation = useDeleteCategoryInventory()
const deleteSupplierMutation = useDeleteSupplier()

// ── Filtros de stock ─────────────────────────────────────────────────────────
const activeCategoryId = ref<number | null>(null)
const search = ref('')

// ── Vista de reposición por proveedor ────────────────────────────────────────
const reposicionBySupplier = computed(() => {
  const lowStock = (products.value ?? []).filter(p => p.stockBajo)
  if (!lowStock.length) return []

  const bySupplier = new Map<string, { supplierId: number | null, items: typeof lowStock }>()

  for (const p of lowStock) {
    const key = p.supplierName || '__sin_proveedor__'
    if (!bySupplier.has(key)) {
      bySupplier.set(key, { supplierId: p.supplierId ?? null, items: [] })
    }
    bySupplier.get(key)!.items.push(p)
  }

  return [...bySupplier.entries()]
    .map(([name, group]) => ({ supplierName: name === '__sin_proveedor__' ? null : name, ...group }))
    .sort((a, b) => (a.supplierName ?? 'zzz').localeCompare(b.supplierName ?? 'zzz'))
})

// ── Vista de movimientos ──────────────────────────────────────────────────────
const movView = ref<'grouped' | 'detail'>('grouped')
const movTypeFilter = ref('')
const movSearch = ref('')

const filteredMovements = computed(() => {
  let list = movements.value ?? []
  if (movTypeFilter.value) list = list.filter(m => m.tipo === movTypeFilter.value)
  if (movSearch.value.trim()) {
    const q = movSearch.value.trim().toLowerCase()
    list = list.filter(m => m.productName?.toLowerCase().includes(q))
  }
  return list
})

/** Agrupa movimientos por fecha (día) y por producto, sumando cantidades */
const groupedMovements = computed(() => {
  const list = filteredMovements.value
  if (!list.length) return []

  // Agrupar por día
  const byDay = new Map<string, typeof list>()
  for (const m of list) {
    const day = new Date(m.fecha).toLocaleDateString('es-PE', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
    })
    if (!byDay.has(day)) byDay.set(day, [])
    byDay.get(day)!.push(m)
  }

  return [...byDay.entries()].map(([date, movs]) => {
    // Dentro de cada día, agrupar por producto
    const byProduct = new Map<string, { entradas: number, ventas: number, mermas: number, salidas: number }>()
    for (const m of movs) {
      const name = m.productName ?? '—'
      if (!byProduct.has(name)) byProduct.set(name, { entradas: 0, ventas: 0, mermas: 0, salidas: 0 })
      const entry = byProduct.get(name)!
      const qty = Number(m.cantidad ?? 0)
      if (m.tipo === 'ENTRADA') entry.entradas += qty
      else if (m.tipo === 'SALIDA_VENTA') entry.ventas += qty
      else if (m.tipo === 'MERMA') entry.mermas += qty
      else entry.salidas += qty
    }

    const rows = [...byProduct.entries()]
      .map(([productName, counts]) => {
        const unit = products.value?.find(p => p.name === productName)?.unitary ?? ''
        return {
          productName,
          unit,
          entradas: counts.entradas,
          ventas: counts.ventas,
          mermas: counts.mermas,
          neto: counts.entradas - counts.ventas - counts.mermas - counts.salidas
        }
      })
      .sort((a, b) => a.productName.localeCompare(b.productName))

    return { date, rows }
  })
})

const activeCategory = computed(() =>
  categories.value?.find(c => c.id === activeCategoryId.value) ?? null
)

const getByCategory = (catId: number) =>
  (products.value ?? []).filter(p => p.categoryId === catId)

const visibleProducts = computed(() => {
  let list = activeCategoryId.value === null
    ? (products.value ?? [])
    : getByCategory(activeCategoryId.value)
  const q = search.value.trim().toLowerCase()
  if (q) list = list.filter(p => p.name.toLowerCase().includes(q))
  return list
})

const visibleLowStockCount = computed(() =>
  visibleProducts.value.filter(p => p.stockBajo).length
)

// ── Tabs ─────────────────────────────────────────────────────────────────────
const tabItems = [
  { label: 'Stock Actual', slot: 'stock', icon: 'i-lucide-package' },
  { label: 'Reposición', slot: 'reposicion', icon: 'i-lucide-shopping-cart' },
  { label: 'Movimientos', slot: 'movimientos', icon: 'i-lucide-arrow-left-right' },
  { label: 'Categorías', slot: 'categorias', icon: 'i-lucide-folder' },
  { label: 'Proveedores', slot: 'proveedores', icon: 'i-lucide-truck' },
  { label: 'Reportes', slot: 'reportes', icon: 'i-lucide-chart-bar' }
]

const reportPeriods = [
  { label: 'Semanal', value: 'weekly' },
  { label: 'Mensual', value: 'monthly' },
  { label: 'Trimestral', value: 'quarterly' },
  { label: 'Anual', value: 'yearly' }
]

// ── Exportar reporte a Excel ──────────────────────────────────────────────────
const isExporting = ref(false)

async function loadExcelJS() {
  // Carga diferida desde la dependencia local (Vite usa el bundle de navegador
  // declarado en el campo `browser` de exceljs). Sin CDN externo ni script inyectado.
  const mod = await import('exceljs')
  return mod.default ?? mod
}

async function exportReportToExcel() {
  if (!report.value) return
  isExporting.value = true
  await new Promise(res => setTimeout(res, 80))

  try {
    const ExcelJS = await loadExcelJS()

    // ── Fetch los 4 períodos en paralelo ─────────────────────────────────────
    const PERIOD_KEYS = ['weekly', 'monthly', 'quarterly', 'yearly'] as const
    const PERIOD_LABELS: Record<string, string> = { weekly: 'Semanal', monthly: 'Mensual', quarterly: 'Trimestral', yearly: 'Anual' }

    const allReports = await Promise.all(
      PERIOD_KEYS.map(async (p) => {
        const res = await client.get({ url: `/api/inventory-movements/report?period=${p}` })
        return res.data as typeof report.value
      })
    )

    // ── Estilos reutilizables ExcelJS ─────────────────────────────────────────
    const BORDER_THIN = (argb = 'FFD1D5DB') => ({ style: 'thin' as const, color: { argb } })
    const BORDERS_ALL = (argb = 'FFD1D5DB') => ({ top: BORDER_THIN(argb), bottom: BORDER_THIN(argb), left: BORDER_THIN(argb), right: BORDER_THIN(argb) })

    function styleTitle(cell: ExcelJS.Cell, bgArgb = 'FFF59E0B') {
      cell.font = { name: 'Calibri', bold: true, size: 16, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } }
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
    }
    function styleSubtitle(cell: ExcelJS.Cell) {
      cell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF6B7280' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
    }
    function styleColHeader(cell: ExcelJS.Cell, bgArgb = 'FFF59E0B') {
      cell.font = { name: 'Calibri', bold: true, size: 10, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } }
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      cell.border = BORDERS_ALL(bgArgb)
    }
    function styleData(cell: ExcelJS.Cell, align: 'left' | 'center' | 'right' = 'left', alt = false, bold = false) {
      cell.font = { name: 'Calibri', size: 10, bold, color: { argb: 'FF111827' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: alt ? 'FFFFF7ED' : 'FFFFFFFF' } }
      cell.alignment = { vertical: 'middle', horizontal: align }
      cell.border = BORDERS_ALL()
    }
    function styleNum(cell: ExcelJS.Cell, colorArgb: string, alt = false) {
      cell.font = { name: 'Calibri', bold: true, size: 11, color: { argb: colorArgb } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: alt ? 'FFFFF7ED' : 'FFFFFFFF' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      cell.border = BORDERS_ALL()
    }
    function styleBadge(cell: ExcelJS.Cell, type: 'ok' | 'warn' | 'error') {
      const map = {
        ok: { font: 'FF065F46', bg: 'FFD1FAE5', border: 'FF6EE7B7' },
        warn: { font: 'FF92400E', bg: 'FFFEF3C7', border: 'FFFCD34D' },
        error: { font: 'FF7F1D1D', bg: 'FFFEE2E2', border: 'FFFCA5A5' }
      }
      const m = map[type]
      cell.font = { name: 'Calibri', bold: true, size: 10, color: { argb: m.font } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: m.bg } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
      cell.border = BORDERS_ALL(m.border)
    }
    function styleSectionHeader(cell: ExcelJS.Cell) {
      cell.font = { name: 'Calibri', bold: true, size: 11, color: { argb: 'FFFFFFFF' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF374151' } }
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
      cell.border = BORDERS_ALL('FF374151')
    }

    // ── Función para escribir una hoja de período ─────────────────────────────
    function buildPeriodSheet(wb: ExcelJS.Workbook, rpt: InventoryReport | undefined, label: string) {
      if (!rpt) return
      const ws = wb.addWorksheet(label)
      ws.properties.defaultRowHeight = 18
      ws.getColumn(1).width = 30
      ws.getColumn(2).width = 16
      ws.getColumn(3).width = 16
      ws.getColumn(4).width = 16
      ws.getColumn(5).width = 14; ws.getColumn(6).width = 14

      let row = 1

      // Título
      ws.getRow(row).height = 32
      ws.getCell(row, 1).value = `REPORTE DE INVENTARIO — ${label.toUpperCase()}`
      for (let c = 1; c <= 6; c++) styleTitle(ws.getCell(row, c))
      ws.mergeCells(row, 1, row, 6)
      row++

      // Subtítulo
      ws.getRow(row).height = 18
      ws.getCell(row, 1).value = `${formatDate(rpt.startDate)} — ${formatDate(rpt.endDate)}`
      for (let c = 1; c <= 6; c++) styleSubtitle(ws.getCell(row, c))
      ws.mergeCells(row, 1, row, 6)
      row++

      // Fila vacía
      ws.getRow(row).height = 8; row++

      // Sección: KPIs
      ws.getRow(row).height = 20
      ws.getCell(row, 1).value = '  MÉTRICAS CLAVE DEL PERÍODO'
      for (let c = 1; c <= 6; c++) styleSectionHeader(ws.getCell(row, c))
      ws.mergeCells(row, 1, row, 6)
      row++

      // KPI labels row
      ws.getRow(row).height = 28
      const kpiLabels = ['Insumos activos', 'Unid. ingresadas', 'Unid. retiradas', 'Unid. en merma', 'Por vencer', 'Bajo stock']
      kpiLabels.forEach((l, i) => {
        ws.getCell(row, i + 1).value = l
        const c = ws.getCell(row, i + 1)
        c.font = { name: 'Calibri', size: 9, color: { argb: 'FF6B7280' } }
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } }
        c.alignment = { vertical: 'middle', horizontal: 'center' }
        c.border = BORDERS_ALL()
      })
      row++

      // KPI values row
      ws.getRow(row).height = 32
      const kpiColors = ['FF2563EB', 'FF059669', 'FFDC2626', 'FFD97706',
        (rpt.expiringCount > 0 ? 'FFD97706' : 'FF059669'),
        (rpt.lowStockCount > 0 ? 'FFD97706' : 'FF059669')]
      const kpiVals = [rpt.totalProducts, Number(rpt.cantidadEntradas), Number(rpt.cantidadSalidas), Number(rpt.cantidadMermas), rpt.expiringCount, rpt.lowStockCount]
      kpiVals.forEach((v, i) => {
        ws.getCell(row, i + 1).value = v
        styleNum(ws.getCell(row, i + 1), kpiColors[i]!)
      })
      row++

      // Fila vacía
      ws.getRow(row).height = 8; row++

      // ── Por categoría ─────────────────────────────────────────────────────
      if (rpt.byCategory?.length) {
        ws.getRow(row).height = 20
        ws.getCell(row, 1).value = '  MOVIMIENTOS POR CATEGORÍA'
        styleSectionHeader(ws.getCell(row, 1))
        for (let c = 2; c <= 5; c++) {
          ws.getCell(row, c).value = ''
          styleSectionHeader(ws.getCell(row, c))
        }
        ws.mergeCells(row, 1, row, 5)
        row++

        ws.getRow(row).height = 22
        const catHdrs = ['Categoría', 'N° Entradas', 'N° Salidas', 'N° Mermas', 'Cant. Merma']
        const catColors = ['FF374151', 'FF059669', 'FFDC2626', 'FFD97706', 'FFD97706']
        catHdrs.forEach((h, i) => {
          ws.getCell(row, i + 1).value = h
          styleColHeader(ws.getCell(row, i + 1), catColors[i])
        })
        row++

        rpt.byCategory.forEach((cat: InventoryReportCategorySummary, i: number) => {
          const alt = i % 2 === 1
          ws.getRow(row).height = 18
          ws.getCell(row, 1).value = cat.categoryName; styleData(ws.getCell(row, 1), 'left', alt)
          ws.getCell(row, 2).value = cat.totalEntradas; styleNum(ws.getCell(row, 2), 'FF059669', alt)
          ws.getCell(row, 3).value = cat.totalSalidas; styleNum(ws.getCell(row, 3), 'FFDC2626', alt)
          ws.getCell(row, 4).value = cat.totalMermas; styleNum(ws.getCell(row, 4), 'FFD97706', alt)
          ws.getCell(row, 5).value = Number(cat.cantidadMermas); styleNum(ws.getCell(row, 5), 'FFD97706', alt)
          row++
        })
        ws.getRow(row).height = 8; row++
      }

      // ── Por proveedor ─────────────────────────────────────────────────────
      if (rpt.bySupplier?.length) {
        ws.getRow(row).height = 20
        ws.getCell(row, 1).value = '  COMPRAS POR PROVEEDOR'
        styleSectionHeader(ws.getCell(row, 1))
        for (let c = 2; c <= 3; c++) {
          ws.getCell(row, c).value = ''
          styleSectionHeader(ws.getCell(row, c))
        }
        ws.mergeCells(row, 1, row, 3)
        row++

        ws.getRow(row).height = 22
        ;[['Proveedor', 'FF374151'], ['N° Entradas', 'FF059669'], ['Cant. Recibida', 'FF059669']].forEach(([h, c], i) => {
          ws.getCell(row, i + 1).value = h; styleColHeader(ws.getCell(row, i + 1), c)
        })
        row++

        rpt.bySupplier.forEach((sup: InventoryReportSupplierSummary, i: number) => {
          const alt = i % 2 === 1
          ws.getRow(row).height = 18
          ws.getCell(row, 1).value = sup.supplierName; styleData(ws.getCell(row, 1), 'left', alt)
          ws.getCell(row, 2).value = sup.totalEntradas; styleNum(ws.getCell(row, 2), 'FF059669', alt)
          ws.getCell(row, 3).value = Number(sup.cantidadEntradas); styleNum(ws.getCell(row, 3), 'FF059669', alt)
          row++
        })
        ws.getRow(row).height = 8; row++
      }

      // ── Top movimientos ───────────────────────────────────────────────────
      if (rpt.topMovements?.length) {
        ws.getRow(row).height = 20
        ws.getCell(row, 1).value = '  TOP INSUMOS CON MÁS MOVIMIENTO'
        styleSectionHeader(ws.getCell(row, 1))
        for (let c = 2; c <= 3; c++) {
          ws.getCell(row, c).value = ''
          styleSectionHeader(ws.getCell(row, c))
        }
        ws.mergeCells(row, 1, row, 3)
        row++

        ws.getRow(row).height = 22
        ;[['Insumo', 'FF374151'], ['Entradas', 'FF059669'], ['Salidas', 'FFDC2626']].forEach(([h, c], i) => {
          ws.getCell(row, i + 1).value = h; styleColHeader(ws.getCell(row, i + 1), c)
        })
        row++

        rpt.topMovements.forEach((m: InventoryReportMovementSummary, i: number) => {
          const alt = i % 2 === 1
          ws.getRow(row).height = 18
          ws.getCell(row, 1).value = m.productName; styleData(ws.getCell(row, 1), 'left', alt)
          ws.getCell(row, 2).value = m.totalEntradas; styleNum(ws.getCell(row, 2), 'FF059669', alt)
          ws.getCell(row, 3).value = m.totalSalidas; styleNum(ws.getCell(row, 3), 'FFDC2626', alt)
          row++
        })
      }
    }

    // ── Workbook ──────────────────────────────────────────────────────────────
    const wb = new ExcelJS.Workbook()
    wb.creator = 'Kantus'
    wb.created = new Date()

    // ── Hoja 1: Comparativo todos los períodos ────────────────────────────────
    const wsComp = wb.addWorksheet('Comparativo')
    wsComp.properties.defaultRowHeight = 18
    wsComp.getColumn(1).width = 28
    ;['Semanal', 'Mensual', 'Trimestral', 'Anual'].forEach((_, i) => { wsComp.getColumn(i + 2).width = 15 })

    let rComp = 1
    wsComp.getRow(rComp).height = 32
    wsComp.getCell(rComp, 1).value = 'COMPARATIVO DE PERÍODOS — KANTUS'
    styleTitle(wsComp.getCell(rComp, 1))
    for (let c = 2; c <= 5; c++) {
      wsComp.getCell(rComp, c).value = ''
      styleTitle(wsComp.getCell(rComp, c))
    }
    wsComp.mergeCells(rComp, 1, rComp, 5)
    rComp++

    wsComp.getRow(rComp).height = 18
    wsComp.getCell(rComp, 1).value = `Generado: ${new Date().toLocaleString('es-PE')}`
    styleSubtitle(wsComp.getCell(rComp, 1))
    for (let c = 2; c <= 5; c++) {
      wsComp.getCell(rComp, c).value = ''
      styleSubtitle(wsComp.getCell(rComp, c))
    }
    wsComp.mergeCells(rComp, 1, rComp, 5)
    rComp++

    wsComp.getRow(rComp).height = 8; rComp++

    // Headers de períodos
    wsComp.getRow(rComp).height = 22
    wsComp.getCell(rComp, 1).value = 'Métrica'; styleColHeader(wsComp.getCell(rComp, 1))
    PERIOD_KEYS.forEach((_, i) => {
      wsComp.getCell(rComp, i + 2).value = Object.values(PERIOD_LABELS)[i]
      styleColHeader(wsComp.getCell(rComp, i + 2))
    })
    rComp++

    const metrics = [
      ['Insumos activos', (r: InventoryReport) => r.totalProducts, 'FF2563EB'],
      ['Unid. ingresadas', (r: InventoryReport) => Number(r.cantidadEntradas), 'FF059669'],
      ['Unid. retiradas', (r: InventoryReport) => Number(r.cantidadSalidas), 'FFDC2626'],
      ['Unid. en merma', (r: InventoryReport) => Number(r.cantidadMermas), 'FFD97706'],
      ['N° eventos merma', (r: InventoryReport) => r.totalMermas, 'FFD97706'],
      ['Bajo stock', (r: InventoryReport) => r.lowStockCount, 'FFD97706'],
      ['Por vencer (7d)', (r: InventoryReport) => r.expiringCount, 'FFD97706'],
      ['Vencidos', (r: InventoryReport) => r.expiredCount, 'FFDC2626']
    ] as const

    metrics.forEach(([label, fn, color], mi) => {
      const alt = mi % 2 === 1
      wsComp.getRow(rComp).height = 20
      wsComp.getCell(rComp, 1).value = label; styleData(wsComp.getCell(rComp, 1), 'left', alt, true)
      allReports.forEach((rpt, i) => {
        wsComp.getCell(rComp, i + 2).value = rpt ? fn(rpt) : '—'
        styleNum(wsComp.getCell(rComp, i + 2), color, alt)
      })
      rComp++
    })

    // ── Hojas de períodos ─────────────────────────────────────────────────────
    PERIOD_KEYS.forEach((key, i) => {
      buildPeriodSheet(wb, allReports[i], PERIOD_LABELS[key]!)
    })

    // ── Hoja de Stock Actual ──────────────────────────────────────────────────
    if (products.value?.length) {
      const wsStock = wb.addWorksheet('Stock Actual')
      wsStock.properties.defaultRowHeight = 18
      wsStock.getColumn(1).width = 30; wsStock.getColumn(2).width = 20
      wsStock.getColumn(3).width = 14; wsStock.getColumn(4).width = 14
      wsStock.getColumn(5).width = 12
      wsStock.getColumn(6).width = 14
      wsStock.getColumn(7).width = 16

      let rS = 1
      wsStock.getRow(rS).height = 32
      wsStock.getCell(rS, 1).value = 'STOCK ACTUAL DE INVENTARIO'
      styleTitle(wsStock.getCell(rS, 1))
      for (let c = 2; c <= 7; c++) {
        wsStock.getCell(rS, c).value = ''
        styleTitle(wsStock.getCell(rS, c))
      }
      wsStock.mergeCells(rS, 1, rS, 7)
      rS++

      wsStock.getRow(rS).height = 18
      wsStock.getCell(rS, 1).value = `Generado: ${new Date().toLocaleString('es-PE')}`
      styleSubtitle(wsStock.getCell(rS, 1))
      for (let c = 2; c <= 7; c++) {
        wsStock.getCell(rS, c).value = ''
        styleSubtitle(wsStock.getCell(rS, c))
      }
      wsStock.mergeCells(rS, 1, rS, 7)
      rS++

      wsStock.getRow(rS).height = 8; rS++

      wsStock.getRow(rS).height = 22
      const stockHdrs = [['Insumo', 'FF374151'], ['Categoría', 'FF374151'], ['Stock actual', 'FF059669'], ['Stock mínimo', 'FF6B7280'], ['Unidad', 'FF6B7280'], ['Estado', 'FF6B7280'], ['Vencimiento', 'FFDC2626']]
      stockHdrs.forEach(([h, c], i) => {
        wsStock.getCell(rS, i + 1).value = h
        styleColHeader(wsStock.getCell(rS, i + 1), c)
      })
      rS++

      products.value.forEach((p, i) => {
        const alt = i % 2 === 1
        wsStock.getRow(rS).height = 18
        wsStock.getCell(rS, 1).value = p.name; styleData(wsStock.getCell(rS, 1), 'left', alt, true)
        wsStock.getCell(rS, 2).value = p.categoryName ?? '—'; styleData(wsStock.getCell(rS, 2), 'left', alt)
        wsStock.getCell(rS, 3).value = Number(p.cantidad)
        styleNum(wsStock.getCell(rS, 3), p.stockBajo ? 'FFD97706' : 'FF059669', alt)
        wsStock.getCell(rS, 4).value = Number(p.stockMinimo); styleData(wsStock.getCell(rS, 4), 'center', alt)
        wsStock.getCell(rS, 5).value = p.unitary; styleData(wsStock.getCell(rS, 5), 'center', alt)
        const statusCell = wsStock.getCell(rS, 6)
        if (!p.status) {
          statusCell.value = 'Inactivo'
          styleBadge(statusCell, 'error')
        } else if (p.stockBajo) {
          statusCell.value = 'Bajo stock'
          styleBadge(statusCell, 'warn')
        } else {
          statusCell.value = 'Normal'
          styleBadge(statusCell, 'ok')
        }
        const expCell = wsStock.getCell(rS, 7)
        expCell.value = p.fechaVencimiento ? formatDate(p.fechaVencimiento) : '—'
        const days = p.fechaVencimiento ? Math.ceil((new Date(p.fechaVencimiento).getTime() - Date.now()) / 86400000) : null
        if (days !== null && days < 0) styleBadge(expCell, 'error')
        else if (days !== null && days <= 7) styleBadge(expCell, 'warn')
        else styleData(expCell, 'center', alt)
        rS++
      })
    }

    // ── Descargar ─────────────────────────────────────────────────────────────
    const buffer = await wb.xlsx.writeBuffer()
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const fecha = new Date().toLocaleDateString('es-PE').replace(/\//g, '-')
    link.download = `inventario_${fecha}.xlsx`
    link.click()
    URL.revokeObjectURL(url)
    toast.add({ title: 'Reporte exportado correctamente', color: 'success' })
  } catch (e) {
    console.error(e)
    toast.add({ title: 'Error al exportar', color: 'error' })
  } finally {
    isExporting.value = false
  }
}

// ── Menú contextual por insumo ───────────────────────────────────────────────
function productMenuItems(p: ProductInventory) {
  return [
    [
      { label: 'Registrar entrada', icon: 'i-lucide-package-plus', onSelect: () => openEntrada(p) },
      { label: 'Registrar merma', icon: 'i-lucide-trash-2', onSelect: () => openMerma(p) }
    ],
    [
      { label: 'Eliminar insumo', icon: 'i-lucide-x-circle', color: 'error' as const, onSelect: () => confirmDelete('product', p.id, p.name) }
    ]
  ]
}

// ── Modales ──────────────────────────────────────────────────────────────────
const isMovementModalOpen = ref(false)
const isProductModalOpen = ref(false)
const isCategoryModalOpen = ref(false)
const isSupplierModalOpen = ref(false)
const isSubmitting = ref(false)

// Merma
const isMermaModalOpen = ref(false)
const mermaProduct = ref<ProductInventory | null>(null)
const mermaForm = ref({ cantidad: null as number | null, razon: '' })

// Entrada rápida desde los 3 puntitos
const movementInitialProductId = ref<number | undefined>(undefined)

// ── Edición ──────────────────────────────────────────────────────────────────
const isEditProductModalOpen = ref(false)
const editingProduct = ref<ProductInventory | null>(null)
const isEditCategoryModalOpen = ref(false)
const editingCategory = ref<CategoryInventory | null>(null)
const isEditSupplierModalOpen = ref(false)
const editingSupplier = ref<Supplier | null>(null)

// ── Confirmación de eliminación ───────────────────────────────────────────────
const isDeleteConfirmOpen = ref(false)
const deleteTarget = ref<{ type: 'product' | 'category' | 'supplier', id: number, name: string } | null>(null)

function confirmDelete(type: 'product' | 'category' | 'supplier', id: number, name: string) {
  deleteTarget.value = { type, id, name }
  isDeleteConfirmOpen.value = true
}
function openEditProduct(p: ProductInventory) {
  editingProduct.value = p
  isEditProductModalOpen.value = true
}
function openEditCategory(c: CategoryInventory) {
  editingCategory.value = c
  isEditCategoryModalOpen.value = true
}
function openEditSupplier(s: Supplier) {
  editingSupplier.value = s
  isEditSupplierModalOpen.value = true
}

function openMerma(p: ProductInventory) {
  mermaProduct.value = p
  mermaForm.value = { cantidad: null, razon: '' }
  isMermaModalOpen.value = true
}
function openEntrada(p: ProductInventory) {
  movementInitialProductId.value = p.id
  isMovementModalOpen.value = true
}
function closeMovementModal() {
  isMovementModalOpen.value = false
  movementInitialProductId.value = undefined
}

async function handleMerma() {
  if (!mermaProduct.value || !mermaForm.value.cantidad || !mermaForm.value.razon) return
  isSubmitting.value = true
  try {
    await addMovementMutation.mutateAsync({
      productInventoryId: mermaProduct.value.id,
      tipo: 'MERMA',
      cantidad: mermaForm.value.cantidad,
      razon: mermaForm.value.razon
    })
    isMermaModalOpen.value = false
    toast.add({ title: 'Merma registrada', color: 'warning' })
  } catch { toast.add({ title: 'Error al registrar la merma', color: 'error' }) } finally { isSubmitting.value = false }
}

// ── Columnas ─────────────────────────────────────────────────────────────────
const tableUi = {
  base: 'table-fixed border-separate border-spacing-0',
  thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
  tbody: '[&>tr]:last:[&>td]:border-b-0',
  th: 'py-2 first:rounded-l-lg last:rounded-r-lg border-y border-default first:border-l last:border-r',
  td: 'border-b border-default',
  separator: 'h-0'
}

const movementColumns = computed<TableColumn<MovementInventory>[]>(() => [
  { accessorKey: 'fecha', header: 'Fecha', cell: ({ row }) => new Date(row.original.fecha).toLocaleString('es-PE') },
  { accessorKey: 'productName', header: 'Insumo' },
  {
    id: 'tipo', header: 'Tipo',
    cell: ({ row }) => {
      const t = row.original.tipo
      const color = t === 'ENTRADA' ? 'success' : t === 'MERMA' ? 'warning' : 'error'
      const label = t === 'ENTRADA' ? 'Entrada' : t === 'MERMA' ? 'Merma' : t === 'SALIDA_VENTA' ? 'Venta' : 'Salida'
      return h(UBadge, { color, variant: 'subtle' }, () => label)
    }
  },
  {
    accessorKey: 'cantidad', header: 'Cantidad',
    cell: ({ row }) => {
      const unit = products.value?.find(p => p.id === row.original.productInventoryId)?.unitary ?? ''
      return h('span', {}, `${row.original.cantidad} ${unit}`)
    }
  },
  { accessorKey: 'razon', header: 'Motivo' }
])

const UButton = resolveComponent('UButton')

const categoryColumns = computed<TableColumn<CategoryInventory>[]>(() => [
  { accessorKey: 'name', header: 'Nombre' },
  { accessorKey: 'description', header: 'Descripción' },
  {
    id: 'status', header: 'Estado',
    cell: ({ row }) => h(UBadge, { color: row.original.status ? 'success' : 'error', variant: 'subtle' }, () => row.original.status ? 'Activa' : 'Inactiva')
  },
  {
    id: 'acciones', header: '',
    cell: ({ row }) => h('div', { class: 'flex items-center gap-1 justify-end' }, [
      h(UButton, { size: 'xs', color: 'neutral', variant: 'ghost', icon: 'i-lucide-pencil', onClick: () => openEditCategory(row.original) }),
      h(UButton, { size: 'xs', color: 'error', variant: 'ghost', icon: 'i-lucide-trash-2', onClick: () => confirmDelete('category', row.original.id, row.original.name) })
    ])
  }
])

const supplierColumns = computed<TableColumn<Supplier>[]>(() => [
  { accessorKey: 'nombre', header: 'Nombre' },
  { accessorKey: 'ruc', header: 'RUC' },
  { accessorKey: 'contacto', header: 'Contacto' },
  { accessorKey: 'email', header: 'Email' },
  { accessorKey: 'telefono', header: 'Teléfono' },
  {
    id: 'estado', header: 'Estado',
    cell: ({ row }) => h(UBadge, { color: row.original.estado ? 'success' : 'error', variant: 'subtle' }, () => row.original.estado ? 'Activo' : 'Inactivo')
  },
  {
    id: 'acciones', header: '',
    cell: ({ row }) => h('div', { class: 'flex items-center gap-1 justify-end' }, [
      h(UButton, { size: 'xs', color: 'neutral', variant: 'ghost', icon: 'i-lucide-pencil', onClick: () => openEditSupplier(row.original) }),
      h(UButton, { size: 'xs', color: 'error', variant: 'ghost', icon: 'i-lucide-trash-2', onClick: () => confirmDelete('supplier', row.original.id, row.original.nombre) })
    ])
  }
])

const topMovementColumns = computed<TableColumn<InventoryReportMovementSummary>[]>(() => [
  { accessorKey: 'productName', header: 'Insumo' },
  { accessorKey: 'totalEntradas', header: 'Entradas', cell: ({ row }) => h('span', { class: 'text-success font-medium' }, `+${row.original.totalEntradas}`) },
  { accessorKey: 'totalSalidas', header: 'Salidas', cell: ({ row }) => h('span', { class: 'text-error font-medium' }, `-${row.original.totalSalidas}`) },
  {
    id: 'neto', header: 'Neto',
    cell: ({ row }) => {
      const neto = row.original.totalEntradas - row.original.totalSalidas
      return h('span', { class: neto >= 0 ? 'text-success font-semibold' : 'text-error font-semibold' }, neto >= 0 ? `+${neto}` : `${neto}`)
    }
  }
])

// ── Helpers de proveedor ──────────────────────────────────────────────────────
function getSupplierPhone(name: string) { return suppliers.value?.find(s => s.nombre === name)?.telefono ?? '' }
function getSupplierEmail(name: string) { return suppliers.value?.find(s => s.nombre === name)?.email ?? '' }

// ── Helpers ───────────────────────────────────────────────────────────────────
function getDaysUntilExpiry(date: string | Date): number {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000)
}
function expiryClass(date: string | Date): string {
  const d = getDaysUntilExpiry(date)
  return d < 0 ? 'text-error' : d <= 7 ? 'text-warning' : 'text-muted'
}
function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ── Handlers ─────────────────────────────────────────────────────────────────
async function handleCreateMovement(data: MovementInventoryRequest) {
  isSubmitting.value = true
  try {
    await addMovementMutation.mutateAsync({
      productInventoryId: data.productInventoryId,
      tipo: data.tipo,
      cantidad: data.cantidad,
      razon: data.razon,
      ...(data.fechaVencimiento ? { fechaVencimiento: data.fechaVencimiento } : {})
    })
    closeMovementModal()
    toast.add({ title: 'Movimiento registrado', color: 'success' })
  } catch { toast.add({ title: 'Error al registrar', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleCreateProduct(data: ProductInventoryRequest) {
  isSubmitting.value = true
  try {
    await createProductInventoryMutation.mutateAsync(data)
    isProductModalOpen.value = false
    toast.add({ title: 'Insumo agregado', color: 'success' })
  } catch { toast.add({ title: 'Error al crear', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleCreateCategory(data: CategoryInventoryRequest) {
  isSubmitting.value = true
  try {
    await createCategoryInventoryMutation.mutateAsync(data)
    isCategoryModalOpen.value = false
    toast.add({ title: 'Categoría creada', color: 'success' })
  } catch { toast.add({ title: 'Error al crear', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleCreateSupplier(data: SupplierRequest) {
  isSubmitting.value = true
  try {
    await createSupplierMutation.mutateAsync({ nombre: data.nombre, ruc: data.ruc, contacto: data.contacto, telefono: data.telefono, email: data.email })
    isSupplierModalOpen.value = false
    toast.add({ title: 'Proveedor agregado', color: 'success' })
  } catch { toast.add({ title: 'Error al crear', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleUpdateProduct(data: ProductInventoryRequest) {
  if (!editingProduct.value) return
  isSubmitting.value = true
  try {
    await updateProductMutation.mutateAsync({ id: editingProduct.value.id, data })
    isEditProductModalOpen.value = false; editingProduct.value = null
    toast.add({ title: 'Insumo actualizado', color: 'success' })
  } catch { toast.add({ title: 'Error al actualizar', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleUpdateCategory(data: CategoryInventoryRequest) {
  if (!editingCategory.value) return
  isSubmitting.value = true
  try {
    await updateCategoryMutation.mutateAsync({ id: editingCategory.value.id, data })
    isEditCategoryModalOpen.value = false; editingCategory.value = null
    toast.add({ title: 'Categoría actualizada', color: 'success' })
  } catch { toast.add({ title: 'Error al actualizar', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleUpdateSupplier(data: SupplierRequest) {
  if (!editingSupplier.value) return
  isSubmitting.value = true
  try {
    await updateSupplierMutation.mutateAsync({
      id: editingSupplier.value.id,
      data: { nombre: data.nombre, ruc: data.ruc, contacto: data.contacto, telefono: data.telefono, email: data.email }
    })
    isEditSupplierModalOpen.value = false; editingSupplier.value = null
    toast.add({ title: 'Proveedor actualizado', color: 'success' })
  } catch { toast.add({ title: 'Error al actualizar', color: 'error' }) } finally { isSubmitting.value = false }
}

async function handleDelete() {
  if (!deleteTarget.value) return
  isSubmitting.value = true
  try {
    const { type, id } = deleteTarget.value
    if (type === 'product') await deleteProductMutation.mutateAsync(id)
    else if (type === 'category') await deleteCategoryMutation.mutateAsync(id)
    else await deleteSupplierMutation.mutateAsync(id)
    isDeleteConfirmOpen.value = false; deleteTarget.value = null
    toast.add({ title: 'Eliminado correctamente', color: 'success' })
  } catch (err) {
    toast.add({ title: getApiErrorMessage(err, 'No se puede eliminar'), color: 'error', duration: 6000 })
  } finally { isSubmitting.value = false }
}
</script>
