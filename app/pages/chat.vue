<template>
  <UDashboardPanel id="chat">
    <template #header>
      <UDashboardNavbar :ui="{ root: 'px-0' }">
        <template #leading>
          <UDashboardSidebarCollapse class="ml-2" />
          <div class="flex items-center gap-2 ml-2">
            <UIcon name="i-lucide-message-circle" class="w-5 h-5 text-primary" />
            <span class="font-bold text-highlighted text-sm">WhatsApp Chat</span>
            <!-- Badge global de alertas -->
            <span
              v-if="chatStore.globalAlertCount > 0"
              class="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-error text-white text-[10px] font-bold"
            >
              {{ chatStore.globalAlertCount }}
            </span>
          </div>
        </template>
        <template #right>
          <!-- Indicador de conexión -->
          <div class="flex items-center gap-1.5 mr-3 text-xs">
            <span
              class="w-2 h-2 rounded-full"
              :class="chatStore.connected ? 'bg-success animate-pulse' : 'bg-muted'"
            />
            <span class="text-muted hidden sm:block">
              {{ chatStore.connected ? 'Conectado' : chatStore.connecting ? 'Conectando…' : 'Desconectado' }}
            </span>
          </div>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <!-- Layout dos columnas: h-full + overflow-hidden para que el scroll sea interno -->
      <div class="flex h-full overflow-hidden">
        <!-- ── Columna izquierda: lista de conversaciones ─────────────────────── -->
        <aside class="w-72 shrink-0 flex flex-col border-r border-default bg-default">
          <!-- Filtro de modo -->
          <div class="flex gap-1 p-2 border-b border-default">
            <button
              v-for="f in filters"
              :key="f.value"
              class="flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition-colors"
              :class="activeFilter === f.value
                ? 'bg-primary/15 text-primary'
                : 'text-muted hover:bg-elevated'"
              @click="activeFilter = f.value"
            >
              {{ f.label }}
            </button>
          </div>

          <!-- Lista -->
          <div class="flex-1 overflow-y-auto">
            <div
              v-if="loadingConversations"
              class="flex items-center justify-center gap-2 py-12 text-muted text-xs"
            >
              <UIcon name="i-lucide-loader-2" class="w-4 h-4 animate-spin" />
              Cargando…
            </div>

            <div v-else-if="!filteredConversations.length" class="flex flex-col items-center justify-center py-12 gap-2 text-muted">
              <UIcon name="i-lucide-message-circle-off" class="w-8 h-8 opacity-20" />
              <p class="text-xs">
                Sin conversaciones
              </p>
            </div>

            <button
              v-for="conv in filteredConversations"
              :key="conv.id"
              class="w-full flex items-start gap-3 px-3 py-3 border-b border-default/50 text-left transition-colors hover:bg-elevated/60"
              :class="chatStore.activeConversationId === conv.id ? 'bg-primary/8' : ''"
              @click="openConversation(conv)"
            >
              <!-- Avatar -->
              <div
                class="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                :class="avatarColor(conv.mode)"
              >
                {{ initials(conv.customerName) }}
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-1 mb-0.5">
                  <span class="text-sm font-semibold text-highlighted truncate">{{ conv.customerName }}</span>
                  <span class="text-[10px] text-muted shrink-0">{{ relativeTime(conv.lastMessageAt) }}</span>
                </div>
                <p class="text-xs text-muted truncate leading-snug">
                  {{ conv.lastMessagePreview ?? '…' }}
                </p>
                <div class="flex items-center gap-1.5 mt-1">
                  <!-- Modo badge -->
                  <span
                    class="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full"
                    :class="modeBadgeClass(conv.mode)"
                  >
                    {{ modeLabel(conv.mode) }}
                  </span>
                  <!-- No leídos -->
                  <span
                    v-if="conv.unreadCount > 0"
                    class="ml-auto inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-success text-white text-[10px] font-bold"
                  >
                    {{ conv.unreadCount }}
                  </span>
                </div>
              </div>
            </button>
          </div>
        </aside>

        <!-- ── Columna derecha: hilo de mensajes ──────────────────────────────── -->
        <div class="flex-1 flex flex-col min-w-0 bg-default">
          <!-- Sin conversación seleccionada -->
          <div
            v-if="!activeConversation"
            class="flex-1 flex flex-col items-center justify-center gap-3 text-muted"
          >
            <div class="w-16 h-16 rounded-2xl bg-elevated flex items-center justify-center">
              <UIcon name="i-lucide-message-square-dot" class="w-8 h-8 opacity-30" />
            </div>
            <p class="text-sm">
              Selecciona una conversación
            </p>
          </div>

          <!-- Conversación activa -->
          <template v-else>
            <!-- Header de la conversación -->
            <div class="flex items-center gap-3 px-4 py-3 border-b border-default shrink-0">
              <!-- Avatar -->
              <div
                class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                :class="avatarColor(activeConversation.mode)"
              >
                {{ initials(activeConversation.customerName) }}
              </div>

              <div class="flex-1 min-w-0">
                <p class="text-sm font-semibold text-highlighted truncate">
                  {{ activeConversation.customerName }}
                </p>
                <p class="text-xs text-muted">
                  +{{ activeConversation.phoneNumber }}
                </p>
              </div>

              <!-- Badge modo -->
              <span
                class="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0"
                :class="modeBadgeClass(activeConversation.mode)"
              >
                {{ modeLabel(activeConversation.mode) }}
              </span>

              <!-- Acciones de modo -->
              <div class="flex items-center gap-1.5 shrink-0">
                <UTooltip v-if="activeConversation.mode === 'BOT'" text="Tomar control manual">
                  <UButton
                    size="xs"
                    color="warning"
                    variant="soft"
                    icon="i-lucide-user-check"
                    @click="changeMode('MANUAL')"
                  >
                    Tomar control
                  </UButton>
                </UTooltip>
                <UTooltip v-if="activeConversation.mode === 'MANUAL'" text="Volver al bot automático">
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    icon="i-lucide-bot"
                    @click="changeMode('BOT')"
                  >
                    Bot
                  </UButton>
                </UTooltip>
                <UTooltip v-if="activeConversation.mode !== 'CLOSED'" text="Cerrar conversación">
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    icon="i-lucide-x-circle"
                    @click="changeMode('CLOSED')"
                  />
                </UTooltip>
                <UTooltip v-if="activeConversation.mode === 'CLOSED'" text="Reabrir conversación">
                  <UButton
                    size="xs"
                    color="success"
                    variant="soft"
                    icon="i-lucide-refresh-cw"
                    @click="changeMode('BOT')"
                  >
                    Reabrir
                  </UButton>
                </UTooltip>
              </div>
            </div>

            <!-- Mensajes -->
            <div ref="messagesContainer" class="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2">
              <div
                v-if="loadingMessages"
                class="flex items-center justify-center gap-2 py-8 text-muted text-xs"
              >
                <UIcon name="i-lucide-loader-2" class="w-4 h-4 animate-spin" />
                Cargando mensajes…
              </div>

              <template v-else>
                <div v-if="!currentMessages.length" class="flex flex-col items-center justify-center py-8 gap-1.5 text-muted">
                  <UIcon name="i-lucide-message-square" class="w-6 h-6 opacity-20" />
                  <p class="text-xs">
                    Sin mensajes aún
                  </p>
                </div>

                <template v-for="(msg, i) in currentMessages" :key="msg.id">
                  <!-- Separador de fecha si cambia el día -->
                  <div
                    v-if="i === 0 || isDifferentDay(currentMessages[i - 1]!.sentAt, msg.sentAt)"
                    class="flex items-center gap-2 my-2"
                  >
                    <div class="flex-1 h-px bg-default" />
                    <span class="text-[10px] text-muted px-2">{{ formatDay(msg.sentAt) }}</span>
                    <div class="flex-1 h-px bg-default" />
                  </div>

                  <!-- Burbuja de mensaje -->
                  <div
                    class="flex"
                    :class="msg.direction === 'INBOUND' ? 'justify-start' : 'justify-end'"
                  >
                    <div
                      class="max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed"
                      :class="msg.direction === 'INBOUND'
                        ? 'bg-elevated text-default rounded-tl-sm'
                        : 'bg-primary/20 text-highlighted rounded-tr-sm border border-primary/20'"
                    >
                      <!-- Autor si es outbound y fue un humano (no bot) -->
                      <p
                        v-if="msg.direction === 'OUTBOUND' && msg.sentByName"
                        class="text-[10px] font-semibold text-primary mb-0.5"
                      >
                        {{ msg.sentByName }}
                      </p>
                      <p v-if="msg.direction === 'OUTBOUND' && !msg.sentByName" class="text-[10px] text-primary/60 mb-0.5">
                        Bot
                      </p>

                      <p class="whitespace-pre-wrap break-words">
                        {{ msg.content }}
                      </p>

                      <!-- Hora + status -->
                      <div class="flex items-center justify-end gap-1 mt-1">
                        <span class="text-[10px] text-muted">{{ formatTime(msg.sentAt) }}</span>
                        <template v-if="msg.direction === 'OUTBOUND'">
                          <UIcon
                            v-if="msg.status === 'READ'"
                            name="i-lucide-check-check"
                            class="w-3 h-3 text-primary"
                          />
                          <UIcon
                            v-else-if="msg.status === 'DELIVERED'"
                            name="i-lucide-check-check"
                            class="w-3 h-3 text-muted"
                          />
                          <UIcon
                            v-else-if="msg.status === 'SENT'"
                            name="i-lucide-check"
                            class="w-3 h-3 text-muted"
                          />
                          <UIcon
                            v-else-if="msg.status === 'FAILED'"
                            name="i-lucide-alert-circle"
                            class="w-3 h-3 text-error"
                          />
                        </template>
                      </div>
                    </div>
                  </div>
                </template>
              </template>
            </div>

            <!-- Input de respuesta -->
            <div class="shrink-0 border-t border-default px-3 py-3">
              <!-- Aviso si está en modo BOT -->
              <div
                v-if="activeConversation.mode === 'BOT'"
                class="flex items-center gap-2 mb-2 px-3 py-2 rounded-lg bg-warning/8 border border-warning/20"
              >
                <UIcon name="i-lucide-bot" class="w-3.5 h-3.5 text-warning shrink-0" />
                <p class="text-xs text-warning">
                  El bot está activo. Toma control para responder manualmente.
                </p>
                <UButton
                  size="xs"
                  color="warning"
                  variant="soft"
                  class="ml-auto shrink-0"
                  @click="changeMode('MANUAL')"
                >
                  Tomar control
                </UButton>
              </div>

              <!-- Aviso si está CLOSED -->
              <div
                v-else-if="activeConversation.mode === 'CLOSED'"
                class="flex items-center gap-2 mb-2 px-3 py-2 rounded-lg bg-muted/10 border border-default"
              >
                <UIcon name="i-lucide-lock" class="w-3.5 h-3.5 text-muted shrink-0" />
                <p class="text-xs text-muted">
                  Conversación cerrada.
                </p>
                <UButton
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  class="ml-auto shrink-0"
                  @click="changeMode('BOT')"
                >
                  Reabrir
                </UButton>
              </div>

              <!-- Input principal -->
              <div class="flex items-end gap-2">
                <textarea
                  ref="inputRef"
                  v-model="inputText"
                  rows="1"
                  placeholder="Escribe un mensaje…"
                  :disabled="activeConversation.mode !== 'MANUAL'"
                  class="flex-1 rounded-2xl border border-default bg-elevated px-4 py-2.5 text-sm text-default resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  style="max-height: 120px; overflow-y: auto;"
                  @keydown.enter.exact.prevent="sendMessage"
                  @input="autoResize"
                />
                <UButton
                  :disabled="!inputText.trim() || sending || activeConversation.mode !== 'MANUAL'"
                  :loading="sending"
                  icon="i-lucide-send"
                  color="primary"
                  class="rounded-full shrink-0"
                  @click="sendMessage"
                />
              </div>
              <p class="text-[10px] text-muted mt-1.5 ml-1">
                Enter para enviar · Shift+Enter para nueva línea
              </p>
            </div>
          </template>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script lang="ts" setup>
import { nextTick, onMounted, onUnmounted, computed, ref, watch } from 'vue'
import type { WhatsAppConversation, ConversationMode } from '~/types'

// El middleware chat-layout.ts elige 'cashier' o 'admin' según el rol
// sin causar re-mount del sidebar (igual que los otros módulos)
definePageMeta({
  layout: 'admin',
  middleware: ['chat-layout']
})

const toast = useToast()
const chatStore = useChatStore()
const { fetchConversations, fetchMessages, sendMessage: apiSend, changeMode: apiChangeMode, markRead } = useChat()
const authStore = useAuthStore()

// ── Filtros ───────────────────────────────────────────────────────────────────
const filters = [
  { value: 'ALL', label: 'Todos' },
  { value: 'BOT', label: 'Bot' },
  { value: 'MANUAL', label: 'Manual' },
  { value: 'CLOSED', label: 'Cerrados' }
] as const

type FilterValue = typeof filters[number]['value']
const activeFilter = ref<FilterValue>('ALL')

const filteredConversations = computed(() => {
  if (activeFilter.value === 'ALL') return chatStore.conversations
  return chatStore.conversations.filter(c => c.mode === activeFilter.value)
})

// ── Conversación activa ────────────────────────────────────────────────────────
const activeConversation = computed<WhatsAppConversation | undefined>(
  () => chatStore.conversations.find(c => c.id === chatStore.activeConversationId)
)

const currentMessages = computed(() => {
  if (!chatStore.activeConversationId) return []
  return chatStore.messages[chatStore.activeConversationId] ?? []
})

// ── Estado de la UI ────────────────────────────────────────────────────────────
const loadingConversations = ref(false)
const loadingMessages = ref(false)
const inputText = ref('')
const sending = ref(false)
const messagesContainer = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)

// ── Inicialización ─────────────────────────────────────────────────────────────
let pollInterval: ReturnType<typeof setInterval> | null = null

onMounted(async () => {
  // Conectar WebSocket
  const token = authStore.user?.token
  if (token) chatStore.connect(token)

  // Cargar conversaciones vía REST
  await loadConversations()

  // Polling de seguridad: garantiza actualizaciones incluso si el WebSocket falla
  pollInterval = setInterval(async () => {
    // Conversaciones: merge inteligente preserva badges ya leídos localmente
    try {
      const list = await fetchConversations()
      chatStore.setConversations(list)
    } catch { /* silencioso */ }

    // Mensajes activos: solo agrega nuevos, no reemplaza los existentes
    const activeId = chatStore.activeConversationId
    if (activeId !== null) {
      try {
        const msgs = await fetchMessages(activeId)
        chatStore.mergeMessages(activeId, msgs)
      } catch { /* silencioso */ }
    }
  }, 4000)
})

onUnmounted(() => {
  if (pollInterval) clearInterval(pollInterval)
  chatStore.disconnect()
  chatStore.setActiveConversation(null)
})

async function loadConversations() {
  loadingConversations.value = true
  try {
    const list = await fetchConversations()
    chatStore.setConversations(list)
  } catch {
    // Backend no disponible o endpoint no implementado aún → mostrar lista vacía
    chatStore.setConversations([])
  } finally {
    loadingConversations.value = false
  }
}

// ── Abrir conversación ─────────────────────────────────────────────────────────
async function openConversation(conv: WhatsAppConversation) {
  if (chatStore.activeConversationId === conv.id) return

  chatStore.setActiveConversation(conv.id)
  chatStore.subscribeToConversation(conv.id)

  // Marcar como leído en el servidor
  if (conv.unreadCount > 0) {
    try { await markRead(conv.id) } catch { /* silencioso */ }
  }

  // Cargar historial si no está en memoria
  if (!chatStore.messages[conv.id]) {
    loadingMessages.value = true
    try {
      const msgs = await fetchMessages(conv.id)
      chatStore.setMessages(conv.id, msgs)
    } catch {
      toast.add({ title: 'Error al cargar mensajes', color: 'error' })
    } finally {
      loadingMessages.value = false
    }
  }

  await nextTick()
  scrollToBottom()
}

// ── Enviar mensaje ─────────────────────────────────────────────────────────────
async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || !chatStore.activeConversationId || sending.value) return
  if (activeConversation.value?.mode !== 'MANUAL') return

  sending.value = true
  const convId = chatStore.activeConversationId
  try {
    const sent = await apiSend(convId, text)
    // El WebSocket también lo recibirá, pero por si acaso lo agregamos localmente
    if (!chatStore.messages[convId]) chatStore.messages[convId] = []
    const exists = chatStore.messages[convId].some(m => m.id === sent.id)
    if (!exists) chatStore.messages[convId].push(sent)
    inputText.value = ''
    if (inputRef.value) inputRef.value.style.height = 'auto'
    await nextTick()
    scrollToBottom()
  } catch {
    toast.add({ title: 'Error al enviar el mensaje', color: 'error' })
  } finally {
    sending.value = false
  }
}

// ── Cambiar modo ───────────────────────────────────────────────────────────────
async function changeMode(mode: ConversationMode) {
  if (!chatStore.activeConversationId) return
  try {
    await apiChangeMode(chatStore.activeConversationId, mode)
    chatStore.updateConversationMode(chatStore.activeConversationId, mode)
    toast.add({ title: `Modo cambiado a ${modeLabel(mode)}`, color: 'success' })
  } catch {
    toast.add({ title: 'Error al cambiar el modo', color: 'error' })
  }
}

// ── Auto-scroll ────────────────────────────────────────────────────────────────
function scrollToBottom() {
  if (!messagesContainer.value) return
  messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
}

watch(currentMessages, async () => {
  await nextTick()
  scrollToBottom()
}, { deep: true })

// Si el WS conecta después de que el usuario ya abrió una conversación → suscribirse
watch(() => chatStore.connected, (isConnected) => {
  if (isConnected && chatStore.activeConversationId !== null) {
    chatStore.subscribeToConversation(chatStore.activeConversationId)
  }
})

// ── Auto-resize textarea ───────────────────────────────────────────────────────
function autoResize(e: Event) {
  const el = e.target as HTMLTextAreaElement
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`
}

// ── Helpers de UI ──────────────────────────────────────────────────────────────
function initials(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

function avatarColor(mode: ConversationMode): string {
  return mode === 'BOT'
    ? 'bg-primary/70'
    : mode === 'MANUAL'
      ? 'bg-warning/80'
      : 'bg-muted/60'
}

function modeBadgeClass(mode: ConversationMode): string {
  return mode === 'BOT'
    ? 'bg-primary/10 text-primary'
    : mode === 'MANUAL'
      ? 'bg-warning/15 text-warning'
      : 'bg-muted/10 text-muted'
}

function modeLabel(mode: ConversationMode): string {
  return mode === 'BOT' ? 'Bot' : mode === 'MANUAL' ? 'Manual' : 'Cerrado'
}

function relativeTime(dateStr: string): string {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = (now.getTime() - d.getTime()) / 1000
  if (diff < 60) return 'ahora'
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' })
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
}

function formatDay(dateStr: string): string {
  const d = new Date(dateStr)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Hoy'
  if (d.toDateString() === yesterday.toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })
}

function isDifferentDay(a: string, b: string): boolean {
  return new Date(a).toDateString() !== new Date(b).toDateString()
}
</script>
