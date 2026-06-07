import type { ZodType, ZodError } from 'zod'

export function useKantusForm<T extends object>(
  schema: ZodType<T>,
  state: T
) {
  const errors = ref<Record<string, string>>({})
  const touched = ref<Record<string, boolean>>({})

  function pathKey(path: readonly PropertyKey[]) {
    return path.join('.')
  }

  function validate(): boolean {
    const result = schema.safeParse(state)
    if (result.success) {
      errors.value = {}
      return true
    }
    const e: Record<string, string> = {}
    for (const issue of (result.error as ZodError).issues) {
      const key = pathKey(issue.path)
      if (!e[key]) e[key] = issue.message
    }
    errors.value = e
    return false
  }

  function touchAll() {
    const keys: Record<string, boolean> = {}
    const walk = (obj: unknown, prefix = '') => {
      if (obj === null || typeof obj !== 'object') return
      for (const k of Object.keys(obj)) {
        const path = prefix ? `${prefix}.${k}` : k
        keys[path] = true
        const val = (obj as Record<string, unknown>)[k]
        if (val && typeof val === 'object' && !Array.isArray(val)) {
          walk(val, path)
        }
      }
    }
    walk(state)
    touched.value = keys
  }

  function touch(key: string) {
    touched.value[key] = true
  }

  function errorOf(key: string): string {
    if (!touched.value[key]) return ''
    return errors.value[key] || ''
  }

  watch(
    () => JSON.parse(JSON.stringify(state)),
    () => {
      if (Object.values(touched.value).some(Boolean)) validate()
    },
    { deep: true }
  )

  return { errors, touched, validate, touchAll, touch, errorOf }
}
