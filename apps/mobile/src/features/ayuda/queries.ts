import type { SupportConversationCreate } from '@billete/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '../../lib/api';
import {
  fetchSupportConversations,
  fetchSupportMessages,
  replyToSupport,
  sendSupportMessage,
} from './api';

export const ayudaKeys = {
  all: ['ayuda'] as const,
  conversations: () => [...ayudaKeys.all, 'conversations'] as const,
  messages: (conversationId: string) => [...ayudaKeys.all, 'messages', conversationId] as const,
};

/** S7 «Tus mensajes». Solo con sesión: sin ella no hay conversaciones que pedir. */
export const useSupportConversations = (enabled: boolean) =>
  useQuery({
    queryKey: ayudaKeys.conversations(),
    queryFn: fetchSupportConversations,
    enabled,
  });

export const useSupportMessages = (conversationId: string) =>
  useInfiniteQuery({
    queryKey: ayudaKeys.messages(conversationId),
    queryFn: ({ pageParam }) => fetchSupportMessages(conversationId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: Boolean(conversationId),
    // Con la conversación abierta, la respuesta del equipo aparece sola.
    refetchInterval: 15_000,
  });

/** S7a «Enviar»: la conversación nueva aparece en «Tus mensajes». */
export function useSendSupportMessage() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      input,
      idempotencyKey,
    }: {
      input: SupportConversationCreate;
      idempotencyKey: string;
    }) => sendSupportMessage(input, idempotencyKey),
    onSuccess: () => client.invalidateQueries({ queryKey: ayudaKeys.conversations() }),
  });
}

/**
 * Contestar en `/ayuda/mensajes/:id` (sin actualización optimista: CLAUDE.md §4). Si el equipo
 * la cerró mientras tanto, se recarga la lista para que la pantalla lo muestre.
 */
export function useReplyToSupport(conversationId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: string; idempotencyKey: string }) =>
      replyToSupport(conversationId, body, idempotencyKey),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ayudaKeys.messages(conversationId) }),
        client.invalidateQueries({ queryKey: ayudaKeys.conversations() }),
      ]),
    onError: (error) => {
      if (isApiError(error, 'CONVERSATION_CLOSED')) {
        void client.invalidateQueries({ queryKey: ayudaKeys.conversations() });
      }
    },
  });
}
