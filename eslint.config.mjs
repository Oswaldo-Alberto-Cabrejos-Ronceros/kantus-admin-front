// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt(
  // Cliente API autogenerado por @hey-api/openapi-ts — no lintar ni formatear
  {
    ignores: [
      'app/api/**',
      '.agents/**',
      '.claude/**'
    ]
  },
  {
    rules: {
      'vue/no-multiple-template-root': 'off',
      'vue/max-attributes-per-line': ['error', { singleline: 3 }],
      // Permite callbacks idiomáticos de Vue y el patrón `valor = x; aplicarEstilo()`,
      // pero sigue marcando líneas con 3+ sentencias.
      '@stylistic/max-statements-per-line': ['error', { max: 2 }]
    }
  }
)
