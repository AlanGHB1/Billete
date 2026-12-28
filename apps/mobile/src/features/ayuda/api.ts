import {
  CONVERSATION_TOPICS,
  conversationListResponseSchema,
  messageListResponseSchema,
  messageSentResponseSchema,
  type ConversationTopic,
  type SupportConversationCreate,
} from '@billete/shared';
import { apiRequest } from '../../lib/api';
import * as demo from './demo';

/** Temas de S7a («¿Sobre qué es?»): los de la API. */
export const SUPPORT_TOPICS = CONVERSATION_TOPICS;
export type SupportTopic = ConversationTopic;

export function isSupportTopic(value: unknown): value is SupportTopic {
  return SUPPORT_TOPICS.some((topic) => topic === value);
}

/** `POST /v1/me/conversations`: abre una conversación de «Escríbenos» (necesita sesión). */
export const SUPPORT_CONVERSATIONS_PATH = '/v1/me/conversations';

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
    demo: () => demo.openSupportConversation(input),
  });
}

/** Tamaño de página de «Tus mensajes» y de los mensajes de una conversación. */
export const PAGE_SIZE = 20;

const withPaging = (path: string, cursor?: string) => {
  const join = path.includes('?') ? '&' : '?';
  return `${path}${join}limit=${PAGE_SIZE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
};

/** S7 «Tus mensajes»: mis conversaciones de «Escríbenos», la más reciente primero. */
export const fetchSupportConversations = () =>
  apiRequest(withPaging(demo.SUPPORT_CONVERSATIONS_LIST_PATH), {
    schema: conversationListResponseSchema,
  });

/** `/ayuda/mensajes/:id`: los mensajes, del más nuevo al más viejo. */
export const fetchSupportMessages = (conversationId: string, cursor?: string) =>
  apiRequest(withPaging(demo.messagesPath(conversationId), cursor), {
    schema: messageListResponseSchema,
  });

/**
 * Contestar al equipo en la misma conversación (`Idempotency-Key`: si se corta y se reintenta,
 * no se duplica). Si el equipo la cerró, la API responde `CONVERSATION_CLOSED`.
 */
export const replyToSupport = (conversationId: string, body: string, idempotencyKey: string) =>
  apiRequest(demo.messagesPath(conversationId), {
    method: 'POST',
    body: { body },
    idempotencyKey,
    schema: messageSentResponseSchema,
    demo: () => demo.replyToSupport(conversationId, body),
  });
