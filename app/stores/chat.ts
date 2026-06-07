import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { Client, type IMessage } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import type { WhatsAppConversation, WhatsAppMessage } from '~/types'

export const useChatStore = defineStore('chat', () => {
  // ── Estado ────────────────────────────────────────────────────────────────────
  const connected = ref(false)
  const connecting = ref(false)
  const conversations = ref<WhatsAppConversation[]>([])
  const messages = ref<Record<number, WhatsAppMessage[]>>({})
  const activeConversationId = ref<number | null>(null)
  /** Conversaciones que el usuario ya abrió (localmente marcadas como leídas) */
  const readConversationIds = ref(new Set<number>())
  /** Número de conversaciones en modo MANUAL con mensajes no leídos (para badge global) */
  const globalAlertCount = ref(0)

  let stompClient: Client | null = null
  const subscriptions = new Map<string, ReturnType<Client['subscribe']>>()

  // ── WebSocket URL ─────────────────────────────────────────────────────────────
  function getSockJsUrl(): string {
    const config = useRuntimeConfig()
    return ((config.public.apiBaseUrl as string) || 'http://localhost:8080') + '/ws'
  }

  // ── Conexión ──────────────────────────────────────────────────────────────────
  function connect(token: string) {
    if (stompClient?.connected || connecting.value) return
    connecting.value = true

    stompClient = new Client({
      // El handshake HTTP de SockJS no acepta headers custom del browser.
      // La autenticación se hace en el frame STOMP CONNECT mediante connectHeaders,
      // que se envían DENTRO del WebSocket ya establecido.
      webSocketFactory: () => new SockJS(getSockJsUrl()),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        connected.value = true
        connecting.value = false
        _subscribeGlobal()
      },
      onDisconnect: () => {
        connected.value = false
        connecting.value = false
      },
      onStompError: (frame) => {
        console.error('[Chat] STOMP error:', frame.headers?.message)
        connecting.value = false
      },
      onWebSocketError: (evt) => {
        console.error('[Chat] WS error:', evt)
        connecting.value = false
      }
    })

    stompClient.activate()
  }

  // Cuando el WebSocket conecta, re-suscribirse a la conversación activa
  // (puede haberse abierto antes de que la conexión estuviera lista)
  watch(connected, (isNowConnected) => {
    if (isNowConnected && activeConversationId.value !== null) {
      subscribeToConversation(activeConversationId.value)
    }
  })

  function disconnect() {
    subscriptions.forEach(sub => sub.unsubscribe())
    subscriptions.clear()
    stompClient?.deactivate()
    stompClient = null
    connected.value = false
    connecting.value = false
  }

  // ── Suscripciones globales ────────────────────────────────────────────────────
  function _subscribeGlobal() {
    if (!stompClient) return

    // Actualización de la lista: el servidor manda la conversación actualizada
    const listSub = stompClient.subscribe('/topic/chat.list', (msg: IMessage) => {
      const updated = JSON.parse(msg.body) as WhatsAppConversation
      const idx = conversations.value.findIndex(c => c.id === updated.id)
      if (idx >= 0) {
        conversations.value[idx] = updated
      } else {
        conversations.value.unshift(updated)
      }
      // Re-ordenar por último mensaje
      conversations.value.sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      )
    })
    subscriptions.set('chat.list', listSub)

    // Alerta: bot escaló a manual → mostrar badge rojo
    const alertSub = stompClient.subscribe('/topic/chat.alert', (msg: IMessage) => {
      const data = JSON.parse(msg.body) as { conversationId: number }
      globalAlertCount.value++
      const idx = conversations.value.findIndex(c => c.id === data.conversationId)
      if (idx >= 0) conversations.value[idx]!.mode = 'MANUAL'
    })
    subscriptions.set('chat.alert', alertSub)
  }

  // ── Suscripción por conversación ──────────────────────────────────────────────
  function subscribeToConversation(conversationId: number) {
    const key = `chat.conv.${conversationId}`
    if (subscriptions.has(key) || !stompClient?.connected) return

    const sub = stompClient.subscribe(`/topic/chat.${conversationId}`, (msg: IMessage) => {
      const message = JSON.parse(msg.body) as WhatsAppMessage
      const existing = messages.value[conversationId] ?? []
      // Evitar duplicados por ID
      if (!existing.some(m => m.id === message.id)) {
        // Spread en lugar de push → garantiza reactividad en objetos anidados
        messages.value = {
          ...messages.value,
          [conversationId]: [...existing, message]
        }
      }
    })
    subscriptions.set(key, sub)
  }

  function unsubscribeFromConversation(conversationId: number) {
    const key = `chat.conv.${conversationId}`
    subscriptions.get(key)?.unsubscribe()
    subscriptions.delete(key)
  }

  // ── Mutaciones de estado ──────────────────────────────────────────────────────
  function setConversations(list: WhatsAppConversation[]) {
    // Preservar unreadCount=0 para conversaciones que el usuario ya abrió
    // (evita que el polling restaure badges ya leídos localmente)
    conversations.value = list.map(conv =>
      readConversationIds.value.has(conv.id)
        ? { ...conv, unreadCount: 0 }
        : conv
    )
    globalAlertCount.value = conversations.value.filter(
      c => c.mode === 'MANUAL' && c.unreadCount > 0
    ).length
  }

  function setMessages(conversationId: number, msgs: WhatsAppMessage[]) {
    messages.value = { ...messages.value, [conversationId]: msgs }
  }

  /**
   * Merge inteligente: solo agrega mensajes nuevos, nunca reemplaza los existentes.
   * Úsalo en el polling para no re-renderizar mensajes ya visibles.
   */
  function mergeMessages(conversationId: number, incoming: WhatsAppMessage[]) {
    const existing = messages.value[conversationId] ?? []
    const existingIds = new Set(existing.map(m => m.id))
    const newOnes = incoming.filter(m => !existingIds.has(m.id))
    if (newOnes.length > 0) {
      messages.value = {
        ...messages.value,
        [conversationId]: [...existing, ...newOnes]
      }
    }
  }

  function setActiveConversation(id: number | null) {
    activeConversationId.value = id
    if (id !== null) {
      // Registrar como leída localmente
      readConversationIds.value = new Set([...readConversationIds.value, id])
      const conv = conversations.value.find(c => c.id === id)
      if (conv && conv.unreadCount > 0) {
        globalAlertCount.value = Math.max(0, globalAlertCount.value - 1)
        conv.unreadCount = 0
      }
    }
  }

  function updateConversationMode(id: number, mode: WhatsAppConversation['mode']) {
    const conv = conversations.value.find(c => c.id === id)
    if (conv) conv.mode = mode
  }

  return {
    // State
    connected,
    connecting,
    conversations,
    messages,
    activeConversationId,
    globalAlertCount,
    // Actions
    connect,
    disconnect,
    subscribeToConversation,
    unsubscribeFromConversation,
    setConversations,
    setMessages,
    mergeMessages,
    setActiveConversation,
    updateConversationMode
  }
})
