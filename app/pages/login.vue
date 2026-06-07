<script lang="ts" setup>
import type { z } from 'zod'
import type { AuthRequest } from '~/types'
import { loginSchema } from '~/utils/validations'
import { client } from '~/api/client.gen'

definePageMeta({ layout: false })

const toast = useToast()
const { useLogin } = useAuth()
const { mutate: login, isPending } = useLogin()

// ── Login state ───────────────────────────────────────────────────────────────
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const errors = ref<{ email?: string, password?: string }>({})
const touched = ref<{ email?: boolean, password?: boolean }>({})

function validate(): boolean {
  const result = loginSchema.safeParse({ email: email.value, password: password.value })
  if (result.success) {
    errors.value = {}
    return true
  }
  errors.value = {}
  for (const issue of (result.error as z.ZodError).issues) {
    const key = issue.path[0] as 'email' | 'password'
    if (!errors.value[key]) errors.value[key] = issue.message
  }
  return false
}

function onSubmit() {
  touched.value = { email: true, password: true }
  if (!validate()) return
  const payload: AuthRequest = { email: email.value, password: password.value }
  login(payload, {
    onSuccess() {
      toast.add({ title: '¡Bienvenido!', description: 'Inicio de sesión exitoso.', color: 'success' })
    },
    onError() {
      toast.add({ title: 'Error al iniciar sesión', description: 'Credenciales inválidas. Por favor, verifique e intente nuevamente', color: 'error' })
    }
  })
}

watch([email, password], () => {
  if (touched.value.email || touched.value.password) validate()
})

// ── Recovery flow ─────────────────────────────────────────────────────────────
// step: 'login' | 'email' | 'code' | 'done'
const step = ref<'login' | 'email' | 'code' | 'done'>('login')

// Step 1 – email
const recoveryEmail = ref('')
const sendingCode = ref(false)
const emailError = ref('')
const emailTouched = ref(false)

function validateRecoveryEmail(): boolean {
  const trimmed = recoveryEmail.value.trim()
  if (!trimmed) {
    emailError.value = 'El correo es obligatorio'
    return false
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    emailError.value = 'Formato inválido'
    return false
  }
  emailError.value = ''
  return true
}

async function sendCode() {
  emailTouched.value = true
  if (!validateRecoveryEmail()) return
  sendingCode.value = true
  try {
    await client.post({
      url: '/api/auth/forgot-password',
      body: { email: recoveryEmail.value.trim() }
    })
    step.value = 'code'
    // Pre-rellenar el email del código
    codeEmail.value = recoveryEmail.value.trim()
  } catch {
    // Siempre mostrar mensaje genérico
    step.value = 'code'
    codeEmail.value = recoveryEmail.value.trim()
  } finally {
    sendingCode.value = false
  }
}

// Step 2 – código + nueva contraseña
const codeDigits = ref<string[]>(['', '', '', '', '', ''])
const codeEmail = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showNewPassword = ref(false)
const showConfirmPw = ref(false)
const resetting = ref(false)
const codeError = ref('')
const passwordError = ref('')
const resendCooldown = ref(0)

const fullCode = computed(() => codeDigits.value.join(''))

/** Referencia a los 6 inputs del código */
const digitRefs = ref<HTMLInputElement[]>([])

function onDigitInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const val = input.value.replace(/\D/g, '').slice(0, 1)
  codeDigits.value[index] = val
  if (val && index < 5) {
    nextTick(() => digitRefs.value[index + 1]?.focus())
  }
}

function onDigitKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !codeDigits.value[index] && index > 0) {
    nextTick(() => digitRefs.value[index - 1]?.focus())
  }
}

function onDigitPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text')?.replace(/\D/g, '').slice(0, 6) ?? ''
  if (text) {
    text.split('').forEach((char, i) => { if (i < 6) codeDigits.value[i] = char })
    nextTick(() => digitRefs.value[Math.min(text.length, 5)]?.focus())
  }
  event.preventDefault()
}

function validateNewPassword(): boolean {
  if (newPassword.value.length < 8) {
    passwordError.value = 'Mínimo 8 caracteres'
    return false
  }
  if (!/(?=.*[A-Za-z])(?=.*\d)/.test(newPassword.value)) {
    passwordError.value = 'Debe contener al menos una letra y un número'
    return false
  }
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = 'Las contraseñas no coinciden'
    return false
  }
  passwordError.value = ''
  return true
}

async function resetPassword() {
  codeError.value = ''
  if (fullCode.value.length !== 6) {
    codeError.value = 'Ingresa el código completo de 6 dígitos'
    return
  }
  if (!validateNewPassword()) return

  resetting.value = true
  try {
    await client.post({
      url: '/api/auth/reset-password',
      body: {
        email: codeEmail.value,
        code: fullCode.value,
        newPassword: newPassword.value
      }
    })
    step.value = 'done'
  } catch (err) {
    const e = err as { response?: { data?: { message?: string } }, data?: { message?: string } }
    const msg = e?.response?.data?.message ?? e?.data?.message ?? ''
    codeError.value = msg || 'Código inválido o expirado. Verifica e intenta de nuevo.'
  } finally {
    resetting.value = false
  }
}

async function resendCode() {
  if (resendCooldown.value > 0) return
  sendingCode.value = true
  try {
    await client.post({
      url: '/api/auth/forgot-password',
      body: { email: codeEmail.value }
    })
    codeDigits.value = ['', '', '', '', '', '']
    codeError.value = ''
    toast.add({ title: 'Nuevo código enviado', color: 'success' })
    // Cooldown 60 segundos
    resendCooldown.value = 60
    const timer = setInterval(() => {
      resendCooldown.value--
      if (resendCooldown.value <= 0) clearInterval(timer)
    }, 1000)
  } catch {
    toast.add({ title: 'No se pudo reenviar', color: 'error' })
  } finally {
    sendingCode.value = false
  }
}

function backToLogin() {
  step.value = 'login'
  recoveryEmail.value = ''
  emailError.value = ''
  emailTouched.value = false
  codeDigits.value = ['', '', '', '', '', '']
  newPassword.value = ''
  confirmPassword.value = ''
  codeError.value = ''
  passwordError.value = ''
  resendCooldown.value = 0
}
</script>

<template>
  <div class="relative min-h-[100dvh] w-full overflow-hidden login-gradient noise-overlay flex items-center justify-center px-4 py-10">
    <UColorModeButton class="absolute top-5 right-5 z-20" />

    <!-- Ambient orbs -->
    <EmberOrb
      :size="520"
      color="amber"
      :opacity="0.38"
      :blur="100"
      class="-top-20 -left-20 z-0"
    />
    <EmberOrb
      :size="460"
      color="wine"
      :opacity="0.30"
      :blur="110"
      class="bottom-[-10rem] right-[-8rem] z-0"
      :delay="2200"
    />
    <EmberOrb
      :size="300"
      color="orange"
      :opacity="0.20"
      :blur="75"
      class="top-1/3 right-[8%] z-0"
      :delay="1100"
    />

    <!-- Ember spark rain -->
    <div class="fixed inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
      <span
        v-for="i in 24"
        :key="i"
        class="ember-spark"
        :style="{ '--spark-x': `${2 + i * 4.1}%`, '--spark-dur': `${2.1 + (i % 7) * 0.28}s`, '--spark-delay': `${-(i * 0.18)}s` }"
      />
    </div>

    <!-- Card -->
    <div
      v-motion
      :initial="{ opacity: 0, y: 30, scale: 0.965 }"
      :enter="{ opacity: 1, y: 0, scale: 1, transition: { duration: 750, delay: 180, type: 'spring', stiffness: 95, damping: 15 } }"
      class="relative z-10 w-full max-w-md"
    >
      <div class="login-shell">
        <div class="glass-premium rounded-[calc(2.25rem-7px)] px-8 pt-10 pb-9 relative overflow-hidden">
          <!-- Inner glows -->
          <span class="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-primary/15 blur-3xl" />
          <span class="pointer-events-none absolute -bottom-12 -left-12 h-44 w-44 rounded-full bg-rose-900/20 blur-3xl" />
          <span class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />

          <div class="relative">
            <!-- Logo (siempre visible) -->
            <div class="flex flex-col items-center mb-8">
              <div class="p-[6px] rounded-[1.5rem] bg-white/[0.05] dark:bg-black/20 ring-1 ring-white/15 shadow-[0_0_50px_-16px_rgba(245,158,11,0.42)] mb-4">
                <div class="relative h-20 w-20 rounded-[calc(1.5rem-6px)] overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]">
                  <img src="/image/logo.jpg" alt="Kantus" class="h-full w-full object-cover">
                  <span class="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-white/10 to-white/30 mix-blend-overlay" />
                </div>
              </div>
              <h1 class="text-3xl font-black tracking-tight leading-none mb-1">
                <span class="text-ember-gradient">Kantus</span>
              </h1>
              <span class="text-[10px] font-bold tracking-[0.30em] uppercase text-muted mb-5">
                Pollería · Sistema de gestión
              </span>
              <span class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[9px] uppercase tracking-[0.22em] font-semibold bg-primary/[0.11] text-primary border border-primary/[0.22]">
                <span class="h-1.5 w-1.5 rounded-full bg-primary animate-pulse-soft" />
                {{ step === 'login' ? 'Acceso seguro' : step === 'done' ? 'Contraseña restablecida' : 'Recuperar contraseña' }}
              </span>
            </div>

            <!-- ── STEP: LOGIN ───────────────────────────────────────────── -->
            <Transition name="slide-fade" mode="out-in">
              <form
                v-if="step === 'login'"
                key="login"
                class="space-y-4"
                novalidate
                @submit.prevent="onSubmit"
              >
                <!-- Email -->
                <div>
                  <div class="kantus-field">
                    <input
                      id="email"
                      v-model="email"
                      type="email"
                      placeholder=" "
                      autocomplete="email"
                      :aria-invalid="!!errors.email"
                      @blur="touched.email = true; validate()"
                    >
                    <label for="email">Correo electrónico</label>
                  </div>
                  <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0">
                    <p v-if="touched.email && errors.email" class="text-xs text-error mt-1.5 ml-1 flex items-center gap-1">
                      <UIcon name="i-lucide-alert-circle" class="h-3 w-3" />{{ errors.email }}
                    </p>
                  </Transition>
                </div>

                <!-- Password -->
                <div>
                  <div class="kantus-field">
                    <input
                      id="password"
                      v-model="password"
                      :type="showPassword ? 'text' : 'password'"
                      placeholder=" "
                      autocomplete="current-password"
                      :aria-invalid="!!errors.password"
                      class="!pr-12"
                      @blur="touched.password = true; validate()"
                    >
                    <label for="password">Contraseña</label>
                    <button
                      type="button"
                      class="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                      @click="showPassword = !showPassword"
                    >
                      <UIcon :name="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-4 w-4" />
                    </button>
                  </div>
                  <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0">
                    <p v-if="touched.password && errors.password" class="text-xs text-error mt-1.5 ml-1 flex items-center gap-1">
                      <UIcon name="i-lucide-alert-circle" class="h-3 w-3" />{{ errors.password }}
                    </p>
                  </Transition>
                </div>

                <!-- Olvidé contraseña -->
                <div class="flex justify-end">
                  <button type="button" class="text-xs text-muted hover:text-primary transition-colors" @click="step = 'email'">
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                <!-- Submit -->
                <div class="pt-1">
                  <button
                    v-motion
                    :hovered="{ scale: 1.016 }"
                    :tapped="{ scale: 0.97 }"
                    type="submit"
                    :disabled="isPending"
                    class="relative w-full rounded-full overflow-hidden flex items-center justify-between px-5 py-3.5 font-semibold text-white group disabled:opacity-70 disabled:cursor-not-allowed shimmer-on-hover"
                    style="background: var(--gradient-ember); box-shadow: 0 8px 32px -10px rgba(234,88,12,0.60), inset 0 1px 0 rgba(255,255,255,0.18);"
                  >
                    <span class="relative z-10 text-sm font-semibold pl-1">
                      {{ isPending ? 'Validando…' : 'Ingresar al sistema' }}
                    </span>
                    <span class="relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-black/20 group-hover:bg-black/30 group-hover:translate-x-0.5 group-hover:scale-110 transition-[transform,background-color] duration-[240ms] ease-[cubic-bezier(0.23,1,0.32,1)]">
                      <UIcon v-if="isPending" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
                      <UIcon v-else name="i-lucide-arrow-right" class="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </form>

              <!-- ── STEP: INGRESAR EMAIL ─────────────────────────────── -->
              <div v-else-if="step === 'email'" key="email" class="space-y-5">
                <div class="text-center space-y-1">
                  <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-2">
                    <UIcon name="i-lucide-mail" class="w-6 h-6 text-primary" />
                  </div>
                  <p class="text-sm font-semibold text-highlighted">
                    Recuperar contraseña
                  </p>
                  <p class="text-xs text-muted leading-relaxed">
                    Ingresa tu correo y te enviaremos un código de 6 dígitos válido por 10 minutos.
                  </p>
                </div>

                <div>
                  <div class="kantus-field">
                    <input
                      id="recovery-email"
                      v-model="recoveryEmail"
                      type="email"
                      placeholder=" "
                      autocomplete="email"
                      :aria-invalid="!!(emailTouched && emailError)"
                      @blur="emailTouched = true; validateRecoveryEmail()"
                      @keydown.enter="sendCode"
                    >
                    <label for="recovery-email">Tu correo registrado</label>
                  </div>
                  <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0">
                    <p v-if="emailTouched && emailError" class="text-xs text-error mt-1.5 ml-1 flex items-center gap-1">
                      <UIcon name="i-lucide-alert-circle" class="h-3 w-3" />{{ emailError }}
                    </p>
                  </Transition>
                </div>

                <div class="flex gap-2 pt-1">
                  <button
                    type="button"
                    class="flex-1 rounded-full py-3 text-sm font-semibold border border-default text-muted hover:bg-elevated transition-colors"
                    @click="backToLogin"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    :disabled="sendingCode"
                    class="flex-1 rounded-full py-3 text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                    style="background: var(--gradient-ember); box-shadow: 0 6px 24px -8px rgba(234,88,12,0.55);"
                    @click="sendCode"
                  >
                    <UIcon v-if="sendingCode" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
                    <span>{{ sendingCode ? 'Enviando…' : 'Enviar código' }}</span>
                  </button>
                </div>
              </div>

              <!-- ── STEP: CÓDIGO + NUEVA CONTRASEÑA ─────────────────── -->
              <div v-else-if="step === 'code'" key="code" class="space-y-5">
                <div class="text-center space-y-1">
                  <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-2">
                    <UIcon name="i-lucide-shield-check" class="w-6 h-6 text-primary" />
                  </div>
                  <p class="text-sm font-semibold text-highlighted">
                    Verifica tu identidad
                  </p>
                  <p class="text-xs text-muted leading-relaxed">
                    Enviamos un código a <span class="font-semibold text-primary">{{ codeEmail }}</span>.<br>Revisa también la carpeta de spam.
                  </p>
                </div>

                <!-- 6 digit inputs -->
                <div>
                  <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-2.5 text-center">
                    Código de 6 dígitos
                  </p>
                  <div class="flex justify-center gap-2">
                    <input
                      v-for="(_, i) in codeDigits"
                      :key="i"
                      :ref="el => { if (el) (digitRefs as HTMLInputElement[])[i] = el as HTMLInputElement }"
                      v-model="codeDigits[i]"
                      type="text"
                      inputmode="numeric"
                      maxlength="1"
                      class="w-11 h-13 rounded-xl border-2 text-center text-xl font-bold tabular-nums bg-default transition-all focus:outline-none focus:border-primary"
                      :class="codeDigits[i] ? 'border-primary/60 text-primary' : 'border-default text-highlighted'"
                      style="height: 3.25rem;"
                      @input="onDigitInput(i, $event)"
                      @keydown="onDigitKeydown(i, $event)"
                      @paste="onDigitPaste"
                    >
                  </div>
                  <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0">
                    <p v-if="codeError" class="text-xs text-error mt-2 text-center flex items-center justify-center gap-1">
                      <UIcon name="i-lucide-alert-circle" class="h-3 w-3" />{{ codeError }}
                    </p>
                  </Transition>
                </div>

                <!-- Nueva contraseña -->
                <div class="space-y-3">
                  <div>
                    <div class="kantus-field">
                      <input
                        id="new-password"
                        v-model="newPassword"
                        :type="showNewPassword ? 'text' : 'password'"
                        placeholder=" "
                        autocomplete="new-password"
                        class="!pr-12"
                        @input="confirmPassword && validateNewPassword()"
                      >
                      <label for="new-password">Nueva contraseña</label>
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                        @click="showNewPassword = !showNewPassword"
                      >
                        <UIcon :name="showNewPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <div class="kantus-field">
                      <input
                        id="confirm-password"
                        v-model="confirmPassword"
                        :type="showConfirmPw ? 'text' : 'password'"
                        placeholder=" "
                        autocomplete="new-password"
                        class="!pr-12"
                        @input="validateNewPassword"
                      >
                      <label for="confirm-password">Confirmar contraseña</label>
                      <button
                        type="button"
                        class="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                        @click="showConfirmPw = !showConfirmPw"
                      >
                        <UIcon :name="showConfirmPw ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="h-4 w-4" />
                      </button>
                    </div>
                    <Transition enter-active-class="transition-all duration-200" enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0">
                      <p v-if="passwordError" class="text-xs text-error mt-1.5 ml-1 flex items-center gap-1">
                        <UIcon name="i-lucide-alert-circle" class="h-3 w-3" />{{ passwordError }}
                      </p>
                    </Transition>
                  </div>
                </div>

                <!-- Password strength hint -->
                <p class="text-[11px] text-muted text-center">
                  Mínimo 8 caracteres · al menos 1 letra y 1 número
                </p>

                <!-- Actions -->
                <div class="flex gap-2 pt-1">
                  <button
                    type="button"
                    class="flex-1 rounded-full py-3 text-sm font-semibold border border-default text-muted hover:bg-elevated transition-colors"
                    @click="step = 'email'"
                  >
                    Volver
                  </button>
                  <button
                    type="button"
                    :disabled="resetting || fullCode.length !== 6"
                    class="flex-1 rounded-full py-3 text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
                    style="background: var(--gradient-ember); box-shadow: 0 6px 24px -8px rgba(234,88,12,0.55);"
                    @click="resetPassword"
                  >
                    <UIcon v-if="resetting" name="i-lucide-loader-2" class="h-4 w-4 animate-spin" />
                    <span>{{ resetting ? 'Verificando…' : 'Restablecer' }}</span>
                  </button>
                </div>

                <!-- Reenviar código -->
                <p class="text-center text-xs text-muted">
                  ¿No llegó el código?
                  <button
                    type="button"
                    class="font-semibold transition-colors"
                    :class="resendCooldown > 0 ? 'text-muted cursor-not-allowed' : 'text-primary hover:text-primary/80'"
                    :disabled="resendCooldown > 0"
                    @click="resendCode"
                  >
                    {{ resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar' }}
                  </button>
                </p>
              </div>

              <!-- ── STEP: ÉXITO ──────────────────────────────────────── -->
              <div v-else-if="step === 'done'" key="done" class="flex flex-col items-center text-center gap-5 py-2">
                <div class="w-16 h-16 rounded-2xl bg-success/10 flex items-center justify-center ring-1 ring-success/20">
                  <UIcon name="i-lucide-check-circle-2" class="w-8 h-8 text-success" />
                </div>
                <div class="space-y-1.5">
                  <p class="text-lg font-bold text-highlighted">
                    ¡Contraseña restablecida!
                  </p>
                  <p class="text-sm text-muted leading-relaxed">
                    Tu contraseña ha sido cambiada exitosamente.<br>Ya puedes iniciar sesión con tu nueva contraseña.
                  </p>
                </div>
                <button
                  type="button"
                  class="w-full rounded-full py-3.5 text-sm font-semibold text-white"
                  style="background: var(--gradient-ember); box-shadow: 0 6px 24px -8px rgba(234,88,12,0.55);"
                  @click="backToLogin"
                >
                  Ir al inicio de sesión
                </button>
              </div>
            </Transition>
          </div>
        </div>
      </div>

      <p class="text-center text-xs text-muted mt-5">
        © {{ new Date().getFullYear() }} Kantus Pollería · Todos los derechos reservados
      </p>
    </div>
  </div>
</template>

<style scoped>
.slide-fade-enter-active,
.slide-fade-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.slide-fade-enter-from {
  opacity: 0;
  transform: translateX(18px);
}
.slide-fade-leave-to {
  opacity: 0;
  transform: translateX(-18px);
}
</style>
