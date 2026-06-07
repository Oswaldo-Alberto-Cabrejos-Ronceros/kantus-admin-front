/**
 * Extrae un mensaje legible de un error de Axios / cliente hey-api
 * (con `body.message` o `response.data.message`) o de un `Error` genérico.
 *
 * Evita repetir el patrón `(err as any)?.body?.message ?? ...` en cada catch.
 */
export function getApiErrorMessage(err: unknown, fallback = 'Ocurrió un error'): string {
  if (typeof err === 'string') return err
  if (err && typeof err === 'object') {
    const e = err as {
      body?: { message?: string }
      response?: { data?: { message?: string } }
      message?: string
    }
    return e.body?.message ?? e.response?.data?.message ?? e.message ?? fallback
  }
  return fallback
}
