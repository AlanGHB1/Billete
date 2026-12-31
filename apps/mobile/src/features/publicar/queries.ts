import type { AppealCreate, SocialPlatform, SubmissionCreate } from '@billete/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  appealSubmission,
  connectSocialAccount,
  disconnectSocialAccount,
  createSubmission,
  fetchCampaignChat,
  fetchMessages,
  fetchMyWork,
  fetchMySubmissions,
  fetchSocialAccounts,
  fetchSubmission,
  sendChatMessage,
} from './api';
import { jobsKeys } from '../trabajos';
import { requestSocialCode } from './socialLogin';

/** Claves de TanStack Query de Publicar (CLAUDE.md §4: centralizadas por funcionalidad). */
export const publicarKeys = {
  all: ['publicar'] as const,
  myWork: (campaignId: string) => ['publicar', 'my-work', campaignId] as const,
  submissions: (campaignId: string) => ['publicar', 'submissions', campaignId] as const,
  submission: (id: string) => ['publicar', 'submission', id] as const,
  social: () => ['publicar', 'social'] as const,
  chat: (campaignId: string) => ['publicar', 'chat', campaignId] as const,
  messages: (conversationId: string) => ['publicar', 'messages', conversationId] as const,
};

/** Lo que cambia «Tus trabajos» y «Tu siguiente paso» de Inicio (fase 3) cuando sube un video. */
const MY_JOBS_KEY = jobsKeys.all;

type Page<T> = { items: T[]; nextCursor: string | null };
/** Cada cuánto se miran mensajes nuevos con un chat abierto. */
export const CHAT_REFRESH_MS = 15_000;

const nextCursorOf = <T>(page: Page<T>) => page.nextCursor ?? undefined;
export const flattenPages = <T>(data: InfiniteData<Page<T>> | undefined): T[] =>
  data?.pages.flatMap((page) => page.items) ?? [];

// ── Lecturas ──────────────────────────────────────────────────────────────

export const useMyWork = (campaignId: string) =>
  useQuery({ queryKey: publicarKeys.myWork(campaignId), queryFn: () => fetchMyWork(campaignId) });

export const useMySubmissions = (campaignId: string) =>
  useInfiniteQuery({
    queryKey: publicarKeys.submissions(campaignId),
    queryFn: ({ pageParam }) => fetchMySubmissions(campaignId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
  });

export const useSubmission = (id: string | undefined) =>
  useQuery({
    queryKey: publicarKeys.submission(id ?? ''),
    queryFn: () => fetchSubmission(id ?? ''),
    enabled: Boolean(id),
  });

export const useSocialAccounts = () =>
  useQuery({ queryKey: publicarKeys.social(), queryFn: fetchSocialAccounts });

export const useCampaignChat = (campaignId: string) =>
  useQuery({
    queryKey: publicarKeys.chat(campaignId),
    queryFn: () => fetchCampaignChat(campaignId),
  });

export const useChatMessages = (conversationId: string | null | undefined) =>
  useInfiniteQuery({
    queryKey: publicarKeys.messages(conversationId ?? ''),
    queryFn: ({ pageParam }) => fetchMessages(conversationId ?? '', pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursorOf,
    enabled: Boolean(conversationId),
    // Con el chat abierto, la respuesta del admin aparece sola.
    refetchInterval: CHAT_REFRESH_MS,
  });

// ── Mutaciones (sin actualizaciones optimistas: CLAUDE.md §4) ─────────────

export function useCreateSubmission() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ input, idempotencyKey }: { input: SubmissionCreate; idempotencyKey: string }) =>
      createSubmission(input, idempotencyKey),
    onSuccess: async (_, { input }) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: publicarKeys.myWork(input.campaignId) }),
        client.invalidateQueries({ queryKey: publicarKeys.submissions(input.campaignId) }),
        client.invalidateQueries({ queryKey: MY_JOBS_KEY }),
      ]);
    },
  });
}

export function useAppealSubmission(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ input, idempotencyKey }: { input: AppealCreate; idempotencyKey: string }) =>
      appealSubmission(id, input, idempotencyKey),
    onSuccess: async (detail) => {
      client.setQueryData(publicarKeys.submission(id), detail);
      await client.invalidateQueries({ queryKey: publicarKeys.submissions(detail.campaignId) });
    },
  });
}

export function useConnectSocial() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      platform,
      idempotencyKey,
    }: {
      platform: SocialPlatform;
      idempotencyKey: string;
    }) => {
      const auth = await requestSocialCode(platform);
      return connectSocialAccount({ platform, ...auth }, idempotencyKey);
    },
    onSuccess: async () => {
      // `socialConnected` de «Mi trabajo» también cambia.
      await client.invalidateQueries({ queryKey: publicarKeys.all });
    },
  });
}

export function useDisconnectSocial() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: disconnectSocialAccount,
    // Igual que al conectar: `socialConnected` de «Mi trabajo» también cambia.
    onSuccess: () => client.invalidateQueries({ queryKey: publicarKeys.all }),
  });
}

export function useSendChatMessage(campaignId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: string; idempotencyKey: string }) =>
      sendChatMessage(campaignId, body, idempotencyKey),
    onSuccess: async (sent) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: publicarKeys.chat(campaignId) }),
        client.invalidateQueries({
          queryKey: publicarKeys.messages(sent.message.conversationId),
        }),
      ]);
    },
  });
}
