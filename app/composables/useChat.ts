import { client } from '~/api/client.gen'
import type { WhatsAppConversation, WhatsAppMessage, ConversationMode } from '~/types'

const BASE = '/api/chat/conversations'

export const useChat = () => {
  // ── Conversaciones ────────────────────────────────────────────────────────────

  // El backend devuelve Page<T> — extraemos .content
  async function fetchConversations(): Promise<WhatsAppConversation[]> {
    const res = await client.get({ url: `${BASE}?page=0&size=50` })
    // El backend devuelve Page<T> (o un array plano) — extractItems normaliza ambos
    return extractItems<WhatsAppConversation>(res.data)
  }

  // ── Mensajes ──────────────────────────────────────────────────────────────────

  async function fetchMessages(conversationId: number): Promise<WhatsAppMessage[]> {
    const res = await client.get({ url: `${BASE}/${conversationId}/messages?page=0&size=100` })
    return extractItems<WhatsAppMessage>(res.data)
  }

  // ── Enviar mensaje manual ─────────────────────────────────────────────────────

  async function sendMessage(conversationId: number, content: string): Promise<WhatsAppMessage> {
    const res = await client.post({
      url: `${BASE}/${conversationId}/send`,
      body: { content }
    })
    if (res.error) throw res.error
    return res.data as WhatsAppMessage
  }

  // ── Cambiar modo BOT / MANUAL / CLOSED ───────────────────────────────────────
  // El backend usa @RequestParam, no @RequestBody → modo va en query string

  async function changeMode(conversationId: number, mode: ConversationMode): Promise<WhatsAppConversation> {
    const res = await client.patch({
      url: `${BASE}/${conversationId}/mode?mode=${mode}`
    })
    if (res.error) throw res.error
    return res.data as WhatsAppConversation
  }

  // ── Marcar como leído ─────────────────────────────────────────────────────────

  async function markRead(conversationId: number): Promise<void> {
    await client.patch({ url: `${BASE}/${conversationId}/read` })
  }

  return {
    fetchConversations,
    fetchMessages,
    sendMessage,
    changeMode,
    markRead
  }
}
