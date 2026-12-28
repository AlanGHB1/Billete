import {
  campaignChatResponseSchema,
  messageListResponseSchema,
  messageSentResponseSchema,
  myWorkSchema,
  socialAccountListSchema,
  socialAccountSchema,
  submissionCreateResponseSchema,
  submissionDetailSchema,
  submissionListResponseSchema,
  type AppealCreate,
  type SocialAccountConnect,
  type SocialPlatform,
  type SubmissionCreate,
} from '@billete/shared';
import { apiRequest } from '../../lib/api';
import * as demo from './demo';

/**
 * Llamadas a la API de Publicar (fase 4). Formas en `@billete/shared` (`submissions.ts`,
 * `social.ts`, `conversations.ts` y `myWorkSchema`). Lo que cambia datos lleva `Idempotency-Key`
 * y, en modo demo, su respuesta sale de `demo.ts`, que también actualiza lo que devuelven los GET.
 */

/** Tamaño de página de «Tus videos» y del chat. */
export const PAGE_SIZE = 20;

const withCursor = (path: string, cursor: string | undefined) => {
  const join = path.includes('?') ? '&' : '?';
  return `${path}${join}limit=${PAGE_SIZE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
};

// ── Lecturas ──────────────────────────────────────────────────────────────

/** S4 «Mi trabajo» y S4·fin. */
export const fetchMyWork = (campaignId: string) =>
  apiRequest(`/v1/me/campaigns/${campaignId}`, { schema: myWorkSchema });

/** S4 «Tus videos», paginado por cursor. */
export const fetchMySubmissions = (campaignId: string, cursor?: string) =>
  apiRequest(withCursor(`/v1/me/submissions?campaignId=${campaignId}`, cursor), {
    schema: submissionListResponseSchema,
  });

/** S4·✕, S4·?, S4·✓ y la fila de S4e. */
export const fetchSubmission = (id: string) =>
  apiRequest(`/v1/submissions/${id}`, { schema: submissionDetailSchema });

/** S4b / S4c: las redes conectadas. */
export const fetchSocialAccounts = () =>
  apiRequest('/v1/me/social-accounts', { schema: socialAccountListSchema });

/** Cabecera de S4g: el admin y la conversación, si ya existe. */
export const fetchCampaignChat = (campaignId: string) =>
  apiRequest(`/v1/campaigns/${campaignId}/chat`, { schema: campaignChatResponseSchema });

/** Mensajes de S4g, del más nuevo al más viejo. */
export const fetchMessages = (conversationId: string, cursor?: string) =>
  apiRequest(withCursor(`/v1/me/conversations/${conversationId}/messages`, cursor), {
    schema: messageListResponseSchema,
  });

// ── Lo que cambia datos ───────────────────────────────────────────────────

/** S4a «Enviar mi video». */
export const createSubmission = (input: SubmissionCreate, idempotencyKey: string) =>
  apiRequest('/v1/submissions', {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: submissionCreateResponseSchema,
    demo: () => demo.createSubmission(input),
  });

/** S4·? «Pedir otra revisión». */
export const appealSubmission = (id: string, input: AppealCreate, idempotencyKey: string) =>
  apiRequest(`/v1/submissions/${id}/appeal`, {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: submissionDetailSchema,
    demo: () => demo.appealSubmission(id, input),
  });

/** S4b «Conectar». */
export const connectSocialAccount = (input: SocialAccountConnect, idempotencyKey: string) =>
  apiRequest('/v1/me/social-accounts', {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: socialAccountSchema,
    demo: () => demo.connectSocialAccount(input),
  });

/** S6c «Desconectar TikTok»: la API deja de contar sus vistas y borra los permisos (204). */
export const disconnectSocialAccount = (platform: SocialPlatform) =>
  apiRequest<null>(`/v1/me/social-accounts/${platform}`, {
    method: 'DELETE',
    demo: () => {
      demo.disconnectSocialAccount(platform);
      return null;
    },
  });

/** S4g «Escribe tu pregunta…». */
export const sendChatMessage = (campaignId: string, body: string, idempotencyKey: string) =>
  apiRequest(`/v1/campaigns/${campaignId}/chat/messages`, {
    method: 'POST',
    body: { body },
    idempotencyKey,
    schema: messageSentResponseSchema,
    demo: () => demo.sendChatMessage(campaignId, body),
  });
