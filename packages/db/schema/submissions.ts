import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { campaigns } from './campaigns';
import {
  appealReasonEnum,
  appealStatusEnum,
  rejectionReasonEnum,
  socialPlatformEnum,
  submissionStatusEnum,
} from './enums';
import { socialAccounts, users } from './users';

/** Regla que la persona marcó al subir (copia del texto, por si la regla cambia después). */
export interface ChecklistItem {
  rule_id: string;
  text: string;
}

/** Señal de riesgo que sumó puntos (§10.1). `key` es la de `fraud_rules`. */
export interface RiskSignal {
  key: string;
  points: number;
  detail?: Record<string, unknown>;
}

/**
 * Videos enviados. Estados y transiciones: `docs/estados.md`.
 * Los datos del video (`external_video_id`, título, portada, duración, fecha) salen de la API
 * oficial de TikTok, cruzando el link con la lista de videos de la cuenta conectada.
 */
export const submissions = pgTable(
  'submissions',
  {
    id: id(),
    campaignId: uuid('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    socialAccountId: uuid('social_account_id')
      .notNull()
      .references(() => socialAccounts.id),
    url: text('url').notNull(),
    platform: socialPlatformEnum('platform').notNull(),
    /** Se llena al encontrar el video en la cuenta conectada. */
    externalVideoId: text('external_video_id'),
    videoTitle: text('video_title'),
    videoDescription: text('video_description'),
    coverImageUrl: text('cover_image_url'),
    durationSeconds: integer('duration_seconds'),
    videoPublishedAt: tstz('video_published_at'),
    checklistConfirmed: jsonb('checklist_confirmed').$type<ChecklistItem[]>().notNull(),
    status: submissionStatusEnum('status').notNull().default('submitted'),
    rejectionReasonCode: rejectionReasonEnum('rejection_reason_code'),
    rejectionNote: text('rejection_note'),
    riskScore: integer('risk_score').notNull().default(0),
    riskSignals: jsonb('risk_signals')
      .$type<RiskSignal[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    earningsFrozen: boolean('earnings_frozen').notNull().default(false),
    reviewedBy: uuid('reviewed_by').references(() => users.id),
    reviewedAt: tstz('reviewed_at'),
    countingStartedAt: tstz('counting_started_at'),
    countingEndsAt: tstz('counting_ends_at'),
    ...timestamps(),
  },
  (t) => [
    /** Un mismo video no se puede enviar dos veces (ni a dos trabajos). */
    uniqueIndex('submissions_platform_video_unique')
      .on(t.platform, t.externalVideoId)
      .where(sql`${t.externalVideoId} IS NOT NULL`),
    index('submissions_user_created_idx').on(t.userId, t.createdAt),
    index('submissions_campaign_status_idx').on(t.campaignId, t.status),
    index('submissions_status_created_idx').on(t.status, t.createdAt),
    check('submissions_risk_score_non_negative', sql`${t.riskScore} >= 0`),
    check('submissions_duration_non_negative', sql`${t.durationSeconds} >= 0`),
    check(
      'submissions_rejected_has_reason',
      sql`${t.status} NOT IN ('rejected', 'rejected_final') OR ${t.rejectionReasonCode} IS NOT NULL`,
    ),
    check(
      'submissions_counting_has_window',
      sql`${t.status} NOT IN ('counting', 'payable', 'paid') OR (${t.countingStartedAt} IS NOT NULL AND ${t.countingEndsAt} IS NOT NULL)`,
    ),
    check(
      'submissions_counting_window_valid',
      sql`${t.countingEndsAt} IS NULL OR ${t.countingEndsAt} > ${t.countingStartedAt}`,
    ),
  ],
).enableRLS();

/** «Pide otra revisión» (S4·?). Una sola por video. */
export const submissionAppeals = pgTable('submission_appeals', {
  id: id(),
  submissionId: uuid('submission_id')
    .notNull()
    .unique()
    .references(() => submissions.id),
  reason: appealReasonEnum('reason').notNull(),
  note: text('note'),
  status: appealStatusEnum('status').notNull().default('pending'),
  resolvedBy: uuid('resolved_by').references(() => users.id),
  resolvedAt: tstz('resolved_at'),
  ...timestamps(),
}).enableRLS();

/**
 * Serie de vistas de cada video (fuente del cálculo de ganancias y de la detección de vistas
 * falsas). Se agrega una fila por captura; nunca se edita.
 */
export const viewSnapshots = pgTable(
  'view_snapshots',
  {
    id: id(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => submissions.id),
    views: bigint('views', { mode: 'number' }).notNull(),
    likes: bigint('likes', { mode: 'number' }).notNull(),
    comments: bigint('comments', { mode: 'number' }).notNull(),
    shares: bigint('shares', { mode: 'number' }).notNull(),
    capturedAt: tstz('captured_at').notNull(),
    ...timestamps(),
  },
  (t) => [
    index('view_snapshots_submission_captured_idx').on(t.submissionId, t.capturedAt),
    check(
      'view_snapshots_counts_non_negative',
      sql`${t.views} >= 0 AND ${t.likes} >= 0 AND ${t.comments} >= 0 AND ${t.shares} >= 0`,
    ),
  ],
).enableRLS();
