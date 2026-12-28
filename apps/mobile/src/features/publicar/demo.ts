import {
  parseVideoLink,
  type AppealCreate,
  type CampaignChatResponse,
  type ConversationListResponse,
  type ConversationSummary,
  type Message,
  type MessageListResponse,
  type MessageSentResponse,
  type MyJobListResponse,
  type MyWork,
  type SocialAccount,
  type SocialAccountConnect,
  type SocialAccountList,
  type SocialPlatform,
  type SubmissionCreate,
  type SubmissionCreateResponse,
  type SubmissionDetail,
  type SubmissionListResponse,
  type SubmissionSummary,
} from '@billete/shared';
import { ApiError } from '../../lib/api';
import { readDemo, setDemoResponse } from '../../lib/demo';

/**
 * Modo demo de Publicar: lo que respondería la API (`apps/api/src/modules/{submissions,social,
 * support}/service.ts`) y lo que cambia en los GET, para que la pantalla siguiente se vea como si
 * hubiera pasado de verdad. Todo vive en memoria (`setDemoResponse`): al cerrar la app se vuelve
 * a la foto. Mismas reglas y mismo orden de errores que la API.
 */

const read = <T>(path: string) => readDemo(path, { guest: false }) as T | undefined;

const myWorkPath = (campaignId: string) => `/v1/me/campaigns/${campaignId}`;
const submissionsPath = (campaignId: string) => `/v1/me/submissions?campaignId=${campaignId}`;
const submissionPath = (id: string) => `/v1/submissions/${id}`;
const SOCIAL_PATH = '/v1/me/social-accounts';
const MY_JOBS_PATH = '/v1/me/campaigns';
const CONVERSATIONS_PATH = '/v1/me/conversations';
const chatPath = (campaignId: string) => `/v1/campaigns/${campaignId}/chat`;
const messagesPath = (conversationId: string) => `/v1/me/conversations/${conversationId}/messages`;

const hex = (length: number) =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16)).join('');

/** Id con forma de UUID v7 (los esquemas de `@billete/shared` lo exigen). */
export function demoId(): string {
  const time = Date.now().toString(16).padStart(12, '0').slice(-12);
  const variant = '89ab'[Math.floor(Math.random() * 4)] ?? '8';
  return `${time.slice(0, 8)}-${time.slice(8)}-7${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

const nowIso = () => new Date().toISOString();

// ── Subir un video (S4a) ──────────────────────────────────────────────────

/** Total de videos de la persona, como `countByUser` de la API: decide S4d o S4e. */
function countMySubmissions(): number {
  const jobs = read<MyJobListResponse>(MY_JOBS_PATH);
  return (jobs?.items ?? []).reduce((total, job) => total + job.videos.total, 0);
}

function allMySubmissions(): SubmissionSummary[] {
  const jobs = read<MyJobListResponse>(MY_JOBS_PATH);
  return (jobs?.items ?? []).flatMap(
    (job) => read<SubmissionListResponse>(submissionsPath(job.id))?.items ?? [],
  );
}

export function createSubmission(input: SubmissionCreate): SubmissionCreateResponse {
  const work = read<MyWork>(myWorkPath(input.campaignId));
  if (!work) throw new ApiError('CAMPAIGN_NOT_JOINED', 403);
  if (!work.canSubmit) throw new ApiError('CAMPAIGN_ENDED', 409);

  const link = parseVideoLink(input.url);
  if (!link) throw new ApiError('SUBMISSION_LINK_INVALID', 400);

  const confirmed = new Set(input.confirmedRuleIds);
  const ruleIds = new Set(work.rules.map((rule) => rule.id));
  if (confirmed.size !== ruleIds.size || [...confirmed].some((id) => !ruleIds.has(id))) {
    throw new ApiError('SUBMISSION_RULES_NOT_CONFIRMED', 400);
  }

  const social = read<SocialAccountList>(SOCIAL_PATH);
  const account = social?.items.find((item) => item.platform === link.platform);
  if (account?.status !== 'active') throw new ApiError('SOCIAL_ACCOUNT_REQUIRED', 403);

  if (allMySubmissions().some((item) => item.url === link.url)) {
    throw new ApiError('SUBMISSION_DUPLICATE', 409);
  }

  const previous = countMySubmissions();
  // El proveedor falso no da título ni portada (`apps/api/src/providers/social.ts`).
  const submission: SubmissionSummary = {
    id: demoId(),
    campaignId: work.job.id,
    title: null,
    coverImageUrl: null,
    url: link.url,
    platform: link.platform,
    status: 'in_review',
    createdAt: nowIso(),
    views: null,
    earnedCents: 0,
    pendingCents: 0,
    currency: work.earnings.currency,
    countingEndsAt: null,
    rejectionReason: null,
  };

  // «Tus videos»: el más nuevo, arriba.
  const list = read<SubmissionListResponse>(submissionsPath(work.job.id));
  setDemoResponse(submissionsPath(work.job.id), {
    items: [submission, ...(list?.items ?? [])],
    nextCursor: list?.nextCursor ?? null,
  } satisfies SubmissionListResponse);

  const detail: SubmissionDetail = {
    ...submission,
    campaign: {
      id: work.job.id,
      title: work.job.title,
      brandName: work.job.brandName,
      imageUrl: work.job.imageUrl,
    },
    rejectionNote: null,
    appeal: null,
    canAppeal: false,
  };
  setDemoResponse(submissionPath(submission.id), detail);

  setDemoResponse(myWorkPath(work.job.id), {
    ...work,
    earnings: { ...work.earnings, totalVideos: work.earnings.totalVideos + 1 },
  } satisfies MyWork);

  const jobs = read<MyJobListResponse>(MY_JOBS_PATH);
  if (jobs) {
    setDemoResponse(MY_JOBS_PATH, {
      ...jobs,
      items: jobs.items.map((job) =>
        job.id === work.job.id
          ? { ...job, videos: { ...job.videos, total: job.videos.total + 1 } }
          : job,
      ),
    } satisfies MyJobListResponse);
  }

  return { submission, isFirstSubmission: previous === 0 };
}

// ── Pide otra revisión (S4·?) ─────────────────────────────────────────────

export function appealSubmission(id: string, input: AppealCreate): SubmissionDetail {
  const detail = read<SubmissionDetail>(submissionPath(id));
  if (!detail) throw new ApiError('NOT_FOUND', 404);
  if (detail.status !== 'rejected' || detail.appeal) {
    throw new ApiError('APPEAL_NOT_ALLOWED', 409);
  }
  const note = input.note?.trim();
  const updated: SubmissionDetail = {
    ...detail,
    status: 'appealed',
    appeal: {
      reason: input.reason,
      note: note ? note : null,
      status: 'pending',
      createdAt: nowIso(),
      resolvedAt: null,
    },
    canAppeal: false,
  };
  setDemoResponse(submissionPath(id), updated);

  const list = read<SubmissionListResponse>(submissionsPath(detail.campaignId));
  if (list) {
    setDemoResponse(submissionsPath(detail.campaignId), {
      ...list,
      items: list.items.map((item) => (item.id === id ? { ...item, status: 'appealed' } : item)),
    } satisfies SubmissionListResponse);
  }
  return updated;
}

// ── Redes (S4b) ───────────────────────────────────────────────────────────

/** Código que el proveedor falso rechaza (`FAKE_SOCIAL_INVALID_CODE` de la API). */
const INVALID_CODE = 'invalid';
const FAKE_HANDLE = /^[a-z0-9._]{2,24}$/;

export function connectSocialAccount(input: SocialAccountConnect): SocialAccount {
  if (input.code === INVALID_CODE) throw new ApiError('SOCIAL_AUTH_FAILED', 400);
  const name = input.code.toLowerCase();
  const handle = `@${FAKE_HANDLE.test(name) ? name : 'creador.demo'}`;
  const list = read<SocialAccountList>(SOCIAL_PATH) ?? { items: [] };
  const current = list.items.find((item) => item.platform === input.platform);
  if (current && current.handle !== handle) {
    throw new ApiError('SOCIAL_ACCOUNT_ALREADY_CONNECTED', 409);
  }

  const account: SocialAccount = current
    ? { ...current, status: 'active' }
    : {
        id: demoId(),
        platform: input.platform,
        handle,
        status: 'active',
        followerCount: null,
        connectedAt: nowIso(),
      };
  setDemoResponse(SOCIAL_PATH, {
    items: current
      ? list.items.map((item) => (item.id === current.id ? account : item))
      : [...list.items, account],
  } satisfies SocialAccountList);

  // «Mi trabajo» de cada trabajo tomado ya sabe que hay una red conectada.
  const jobs = read<MyJobListResponse>(MY_JOBS_PATH);
  for (const job of jobs?.items ?? []) {
    const work = read<MyWork>(myWorkPath(job.id));
    if (work && !work.socialConnected) {
      setDemoResponse(myWorkPath(job.id), { ...work, socialConnected: true } satisfies MyWork);
    }
  }
  return account;
}

/** `social/service.ts › disconnectAccount`: la cuenta pasa a revocada y deja de salir en la lista. */
export function disconnectSocialAccount(platform: SocialPlatform): void {
  const list = read<SocialAccountList>(SOCIAL_PATH) ?? { items: [] };
  const current = list.items.find((item) => item.platform === platform);
  if (!current) throw new ApiError('NOT_FOUND', 404);
  const items = list.items.filter((item) => item.id !== current.id);
  setDemoResponse(SOCIAL_PATH, { items } satisfies SocialAccountList);

  // Sin ninguna red activa, «Mi trabajo» vuelve a pedir que conecte una.
  if (items.some((item) => item.status === 'active')) return;
  const jobs = read<MyJobListResponse>(MY_JOBS_PATH);
  for (const job of jobs?.items ?? []) {
    const work = read<MyWork>(myWorkPath(job.id));
    if (work?.socialConnected) {
      setDemoResponse(myWorkPath(job.id), { ...work, socialConnected: false } satisfies MyWork);
    }
  }
}

// ── Chat con el admin (S4g) ───────────────────────────────────────────────

export function sendChatMessage(campaignId: string, body: string): MessageSentResponse {
  const chat = read<CampaignChatResponse>(chatPath(campaignId));
  if (!chat) throw new ApiError('CAMPAIGN_NOT_JOINED', 403);
  const now = nowIso();
  const text = body.trim();

  // El primer mensaje abre el chat del trabajo.
  const conversationId = chat.conversationId ?? demoId();
  if (!chat.conversationId) {
    setDemoResponse(chatPath(campaignId), {
      ...chat,
      conversationId,
    } satisfies CampaignChatResponse);
  }

  const message: Message = {
    id: demoId(),
    conversationId,
    body: text,
    attachment: null,
    fromMe: true,
    senderName: null,
    createdAt: now,
  };
  const messages = read<MessageListResponse>(messagesPath(conversationId));
  // Del más nuevo al más viejo, como la API.
  setDemoResponse(messagesPath(conversationId), {
    items: [message, ...(messages?.items ?? [])],
    nextCursor: messages?.nextCursor ?? null,
  } satisfies MessageListResponse);

  const conversations = read<ConversationListResponse>(CONVERSATIONS_PATH);
  const existing = conversations?.items.find((item) => item.id === conversationId);
  const conversation: ConversationSummary = {
    id: conversationId,
    type: 'campaign_admin',
    topic: null,
    status: 'open',
    campaign: chat.campaign,
    lastMessage: { body: text, fromMe: true, createdAt: now },
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  setDemoResponse(CONVERSATIONS_PATH, {
    items: [conversation, ...(conversations?.items ?? []).filter((c) => c.id !== conversationId)],
    nextCursor: conversations?.nextCursor ?? null,
  } satisfies ConversationListResponse);

  return { conversation, message };
}
