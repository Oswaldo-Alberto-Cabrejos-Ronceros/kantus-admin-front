import { ref, type Ref } from 'vue'
import { client } from '~/api/client.gen'
import type ExcelJS from 'exceljs'
import type { ProductInventory, InventoryReport, InventoryReportCategorySummary, InventoryReportSupplierSummary, InventoryReportMovementSummary } from '~/types'

/**
 * Genera y descarga el reporte de inventario en Excel (4 hojas de período +
 * comparativo + stock actual). Extraído de inventario.vue para mantener la página ligera.
 */
export function useInventoryExcel(
  report: Ref<InventoryReport | null | undefined>,
  products: Ref<ProductInventory[] | undefined>
) {
  const toast = useToast()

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

  return { isExporting, exportReportToExcel }
}
