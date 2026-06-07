/** Formatea una fecha a `dd mmm yyyy` en español peruano (ej. "07 jun 2026"). */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
}
