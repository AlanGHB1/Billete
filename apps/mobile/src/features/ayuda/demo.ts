import type {
  ConversationListResponse,
  ConversationSummary,
  Message,
  MessageListResponse,
  MessageSentResponse,
  SupportConversationCreate,
} from '@billete/shared';
import { ApiError, newIdempotencyKey } from '../../lib/api';
import { readDemo, setDemoResponse } from '../../lib/demo';

/**
 * Modo demo de «Escríbenos»: lo que respondería la API al escribir, y los GET que cambian con
 * eso (la lista de S7 «Tus mensajes» y los mensajes de cada conversación), como en `publicar/demo`.
 */

/** Todas las conversaciones y solo las de «Escríbenos» (S7 «Tus mensajes»). */
export const ALL_CONVERSATIONS_PATH = '/v1/me/conversations';
export const SUPPORT_CONVERSATIONS_LIST_PATH = '/v1/me/conversations?type=support';
export const messagesPath = (conversationId: string) =>
  `/v1/me/conversations/${conversationId}/messages`;

const read = <T>(path: string) => readDemo(path, { guest: false }) as T | undefined;

/** La conversación pasa arriba de cada lista donde está (la más reciente primero). */
function putFirst(conversation: ConversationSummary) {
  for (const path of [ALL_CONVERSATIONS_PATH, SUPPORT_CONVERSATIONS_LIST_PATH]) {
    const list = read<ConversationListResponse>(path) ?? { items: [], nextCursor: null };
    setDemoResponse(path, {
      ...list,
      items: [conversation, ...list.items.filter((item) => item.id !== conversation.id)],
    } satisfies ConversationListResponse);
  }
}

function addMessage(message: Message) {
  const path = messagesPath(message.conversationId);
  const messages = read<MessageListResponse>(path);
  setDemoResponse(path, {
    items: [message, ...(messages?.items ?? [])],
    nextCursor: messages?.nextCursor ?? null,
  } satisfies MessageListResponse);
}

function myMessage(conversationId: string, body: string, now: string): Message {
  return {
    id: newIdempotencyKey(),
    conversationId,
    body,
    attachment: null,
    fromMe: true,
    senderName: null,
    createdAt: now,
  };
}

/** S7a «Enviar»: una conversación nueva (abierta) con el primer mensaje. */
export function openSupportConversation(input: SupportConversationCreate): MessageSentResponse {
  const now = new Date().toISOString();
  const message = myMessage(newIdempotencyKey(), input.body.trim(), now);
  const conversation: ConversationSummary = {
    id: message.conversationId,
    type: 'support',
    topic: input.topic,
    status: 'open',
    campaign: null,
    lastMessage: { body: message.body, fromMe: true, createdAt: now },
    createdAt: now,
    updatedAt: now,
  };
  putFirst(conversation);
  addMessage(message);
  return { conversation, message };
}

/** Contestar en `/ayuda/mensajes/:id`. Cerrada, como la API: `CONVERSATION_CLOSED`. */
export function replyToSupport(conversationId: string, body: string): MessageSentResponse {
  const list = read<ConversationListResponse>(SUPPORT_CONVERSATIONS_LIST_PATH);
  const current = list?.items.find((item) => item.id === conversationId);
  if (!current) throw new ApiError('NOT_FOUND', 404);
  if (current.status === 'closed') throw new ApiError('CONVERSATION_CLOSED', 409);

  const now = new Date().toISOString();
  const message = myMessage(conversationId, body.trim(), now);
  const conversation: ConversationSummary = {
    ...current,
    lastMessage: { body: message.body, fromMe: true, createdAt: now },
    updatedAt: now,
  };
  putFirst(conversation);
  addMessage(message);
  return { conversation, message };
}
