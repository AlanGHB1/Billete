import {
  CONVERSATION_TOPICS,
  messageSentResponseSchema,
  type ConversationTopic,
  type MessageSentResponse,
  type SupportConversationCreate,
} from '@billete/shared';
import { apiRequest, newIdempotencyKey } from '../../lib/api';

/** Temas de S7a («¿Sobre qué es?»): los de la API. */
export const SUPPORT_TOPICS = CONVERSATION_TOPICS;
export type SupportTopic = ConversationTopic;

export function isSupportTopic(value: unknown): value is SupportTopic {
  return SUPPORT_TOPICS.some((topic) => topic === value);
}

/** `POST /v1/me/conversations`: abre una conversación de «Escríbenos» (necesita sesión). */
export const SUPPORT_CONVERSATIONS_PATH = '/v1/me/conversations';

/** Lo que respondería la API: la conversación nueva (abierta) con el primer mensaje. */
function demoMessageSent(input: SupportConversationCreate): MessageSentResponse {
  const now = new Date().toISOString();
  const conversationId = newIdempotencyKey();
  const body = input.body.trim();
  return {
    conversation: {
      id: conversationId,
      type: 'support',
      topic: input.topic,
      status: 'open',
      campaign: null,
      lastMessage: { body, fromMe: true, createdAt: now },
      createdAt: now,
      updatedAt: now,
    },
    message: {
      id: newIdempotencyKey(),
      conversationId,
      body,
      attachment: null,
      fromMe: true,
      senderName: null,
      createdAt: now,
    },
  };
}

/**
 * S7a «Enviar». Cada envío abre una conversación nueva, por eso lleva `Idempotency-Key`
 * (CLAUDE.md §4): si se corta la conexión y se reintenta, no se duplica. La captura opcional
 * (`attachmentPath`) todavía no se manda: no hay subida de archivos.
 */
export function sendSupportMessage(input: SupportConversationCreate, idempotencyKey: string) {
  return apiRequest(SUPPORT_CONVERSATIONS_PATH, {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: messageSentResponseSchema,
    demo: () => demoMessageSent(input),
  });
}
