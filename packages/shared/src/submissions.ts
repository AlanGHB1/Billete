import { z } from 'zod';
import {
  appealReasonSchema,
  appealStatusSchema,
  rejectionReasonSchema,
  socialPlatformSchema,
  type SocialPlatform,
} from './enums';
import { idSchema } from './ids';
import { currencySchema } from './money';
import { paginatedSchema, paginationQuerySchema } from './pagination';
import { submissionStatusSchema } from './states';

/**
 * Videos enviados (fase 4 · Publicar): S4 «Tus videos», S4a «Subir mi video», S4a·! / S4a·!!,
 * S4d / S4e y S4·✕ / S4·? / S4·✓. El estado del video lo decide la API (CLAUDE.md §0.3, §9).
 */

const isoDateTimeSchema = z.iso.datetime();

// ── Link del video (S4a·!) ─────────────────────────────────────────────────

/**
 * Link de un video ya entendido:
 * - `videoId`: el id del video si va en el link (`tiktok.com/@maria.clips/video/123…`,
 *   `instagram.com/reel/Cxyz…`).
 * - `shortCode`: los links cortos de «Compartir» (`vm.tiktok.com/ZM…`) no llevan el id: la API
 *   lo resuelve con la red.
 */
export interface VideoLink {
  platform: SocialPlatform;
  /** El link limpio, con `https://` y sin `?…`. */
  url: string;
  videoId: string | null;
  shortCode: string | null;
}

/** Máximo de caracteres de un link pegado. */
export const VIDEO_LINK_MAX_LENGTH = 2048;

const LINK_PATTERN = /^(?:https?:\/\/)?([a-z0-9.-]+)(\/[^?#\s]*)?(?:[?#]\S*)?$/i;
const TIKTOK_VIDEO_ID = /^\d{5,25}$/;
const TIKTOK_HANDLE = /^@[A-Za-z0-9._]{1,50}$/;
const SHORT_CODE = /^[A-Za-z0-9]{4,20}$/;
const INSTAGRAM_CODE = /^[A-Za-z0-9_-]{5,40}$/;
const INSTAGRAM_KINDS = new Set(['reel', 'reels', 'p']);

/**
 * Entiende el link que pega la persona (S4a). Devuelve `null` si no es un video de TikTok o de
 * Instagram (S4a·! «Link no válido»). Sin `URL` a propósito: también corre en la app (Hermes).
 *
 * Acepta, con o sin `https://` y `www.`:
 * - TikTok: `tiktok.com/@usuario/video/<id>`, `vm.tiktok.com/<código>`, `vt.tiktok.com/<código>`
 *   y `tiktok.com/t/<código>`.
 * - Instagram: `instagram.com/reel/<código>`, `/reels/<código>`, `/p/<código>` (también con el
 *   usuario delante: `instagram.com/<usuario>/reel/<código>`).
 */
export function parseVideoLink(input: string): VideoLink | null {
  const text = input.trim();
  if (text.length === 0 || text.length > VIDEO_LINK_MAX_LENGTH) return null;
  const match = LINK_PATTERN.exec(text);
  if (!match) return null;
  const host = (match[1] ?? '').toLowerCase().replace(/^(www|m)\./, '');
  const parts = (match[2] ?? '').split('/').filter((part) => part.length > 0);
  const [first, second, third] = parts;

  if (host === 'tiktok.com') {
    if (
      first &&
      TIKTOK_HANDLE.test(first) &&
      second === 'video' &&
      third &&
      TIKTOK_VIDEO_ID.test(third)
    ) {
      return {
        platform: 'tiktok',
        url: `https://www.tiktok.com/${first}/video/${third}`,
        videoId: third,
        shortCode: null,
      };
    }
    if (first === 't' && second && SHORT_CODE.test(second) && parts.length === 2) {
      return {
        platform: 'tiktok',
        url: `https://www.tiktok.com/t/${second}/`,
        videoId: null,
        shortCode: second,
      };
    }
    return null;
  }

  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    if (first && SHORT_CODE.test(first) && parts.length === 1) {
      return {
        platform: 'tiktok',
        url: `https://${host}/${first}/`,
        videoId: null,
        shortCode: first,
      };
    }
    return null;
  }

  if (host === 'instagram.com') {
    // `/reel/<código>` o `/<usuario>/reel/<código>`.
    const offset = first && INSTAGRAM_KINDS.has(first) ? 0 : 1;
    const kind = parts[offset];
    const code = parts[offset + 1];
    if (kind && INSTAGRAM_KINDS.has(kind) && code && INSTAGRAM_CODE.test(code)) {
      if (parts.length !== offset + 2) return null;
      return {
        platform: 'instagram',
        url: `https://www.instagram.com/${kind === 'p' ? 'p' : 'reel'}/${code}/`,
        videoId: code,
        shortCode: null,
      };
    }
    return null;
  }

  return null;
}

// ── Peticiones ─────────────────────────────────────────────────────────────

/**
 * `POST /v1/submissions` (S4a, con `Idempotency-Key`). `confirmedRuleIds` son las reglas que la
 * persona marcó: tienen que estar **todas** las del trabajo (S4a·!!). El link se revisa en la API
 * con `parseVideoLink` para responder `SUBMISSION_LINK_INVALID` (S4a·!) y no un error genérico.
 */
export const submissionCreateSchema = z.object({
  campaignId: idSchema,
  url: z.string().trim().min(1).max(VIDEO_LINK_MAX_LENGTH),
  confirmedRuleIds: z.array(idSchema).max(50),
});
export type SubmissionCreate = z.infer<typeof submissionCreateSchema>;

/** `GET /v1/me/submissions?campaignId=&cursor=&limit=` («Tus videos» de S4). */
export const submissionListQuerySchema = paginationQuerySchema.extend({
  campaignId: idSchema.optional(),
});
export type SubmissionListQuery = z.infer<typeof submissionListQuerySchema>;

/** Máximo del comentario de «Pide otra revisión» (S4·?). Límite técnico. */
export const APPEAL_NOTE_MAX_LENGTH = 500;

/** `POST /v1/submissions/:id/appeal` (S4·?, con `Idempotency-Key`). Una vez por video. */
export const appealCreateSchema = z.object({
  /** «¿Por qué crees que está bien?»: música libre, sí tiene el hashtag, sí es vertical, otra. */
  reason: appealReasonSchema,
  /** «Cuéntanos más (opcional)». */
  note: z.string().trim().max(APPEAL_NOTE_MAX_LENGTH).optional(),
});
export type AppealCreate = z.infer<typeof appealCreateSchema>;

// ── Respuestas ─────────────────────────────────────────────────────────────

/**
 * Un video en «Tus videos» (S4). La app muestra el texto de cada `status` (docs/estados.md):
 * `submitted` / `in_review` «En revisión · menos de 1 hora», `counting` «Contando vistas»,
 * `paid` «Te pagamos», `rejected` «No se aceptó»…
 */
export const submissionSummarySchema = z.object({
  id: idSchema,
  campaignId: idSchema,
  /** Título del video en la red («Clip de hace 20 min»). `null` si la red no lo da. */
  title: z.string().nullable(),
  coverImageUrl: z.string().nullable(),
  url: z.string(),
  platform: socialPlatformSchema,
  status: submissionStatusSchema,
  createdAt: isoDateTimeSchema,
  /** Última captura de vistas («3.400 vistas»). `null` si todavía no se contó. */
  views: z.int().nonnegative().nullable(),
  /** Lo que ya pasó a «Tu dinero» por este video («+$12.40»). */
  earnedCents: z.int(),
  /** Lo que sigue «en camino» por este video. */
  pendingCents: z.int(),
  currency: currencySchema,
  /** Hasta cuándo cuenta vistas. `null` si todavía no se aceptó. */
  countingEndsAt: isoDateTimeSchema.nullable(),
  /** Motivo de «No se aceptó» (S4·✕). `null` si no se rechazó. */
  rejectionReason: rejectionReasonSchema.nullable(),
});
export type SubmissionSummary = z.infer<typeof submissionSummarySchema>;

export const submissionListResponseSchema = paginatedSchema(submissionSummarySchema);
export type SubmissionListResponse = z.infer<typeof submissionListResponseSchema>;

export const appealSchema = z.object({
  reason: appealReasonSchema,
  note: z.string().nullable(),
  /** `pending`: «Lo revisamos otra vez» (S4·✓). */
  status: appealStatusSchema,
  createdAt: isoDateTimeSchema,
  resolvedAt: isoDateTimeSchema.nullable(),
});
export type Appeal = z.infer<typeof appealSchema>;

/** `GET /v1/submissions/:id`: un video con su motivo y su apelación (S4·✕, S4·?, S4·✓). */
export const submissionDetailSchema = submissionSummarySchema.extend({
  campaign: z.object({
    id: idSchema,
    title: z.string(),
    brandName: z.string(),
    imageUrl: z.string().nullable(),
  }),
  /** Lo que escribió quien revisó: «La canción que suena desde el segundo 0:12 tiene dueño…». */
  rejectionNote: z.string().nullable(),
  appeal: appealSchema.nullable(),
  /** «No estoy de acuerdo»: solo si no se aceptó y todavía no pidió otra revisión. */
  canAppeal: z.boolean(),
});
export type SubmissionDetail = z.infer<typeof submissionDetailSchema>;

/**
 * `POST /v1/submissions` (201). `isFirstSubmission` decide la pantalla siguiente: `true` →
 * S4d «¿Activamos las notificaciones?»; `false` → S4e «¡Video enviado!».
 */
export const submissionCreateResponseSchema = z.object({
  submission: submissionSummarySchema,
  isFirstSubmission: z.boolean(),
});
export type SubmissionCreateResponse = z.infer<typeof submissionCreateResponseSchema>;
