import type { Database } from '@billete/db';
import {
  AppError,
  parseVideoLink,
  type AppealCreate,
  type Currency,
  type SubmissionCreate,
  type SubmissionCreateResponse,
  type SubmissionDetail,
  type SubmissionListQuery,
  type SubmissionListResponse,
  type SubmissionStatus,
  type SubmissionSummary,
} from '@billete/shared';
import { assertActive, getAccountHolder } from '../../lib/account-holder';
import { decodeCursor, pageOf } from '../../lib/date-cursor';
import { isUniqueViolation } from '../../lib/db-errors';
import type { PublishDeps } from '../../publish-deps';
import * as campaignsRepo from '../campaigns/repository';
import { jobStatus } from '../campaigns/service';
import * as socialRepo from '../social/repository';
import { readTokens } from '../social/service';
import * as repo from './repository';
import { assertTransition } from './state';

/**
 * Videos (fase 4 · Publicar): subir el link (S4a), «Tus videos» (S4), el detalle de un video no
 * aceptado (S4·✕) y «Pide otra revisión» (S4·?). La revisión del equipo está en `review.ts`.
 */

/** El motivo de «No se aceptó» se ve mientras el video sigue rechazado o en otra revisión. */
const showsRejection = (status: SubmissionStatus) =>
  status === 'rejected' || status === 'appealed' || status === 'rejected_final';

interface Extras {
  views: Map<string, number>;
  earnings: Awaited<ReturnType<typeof repo.earningsBySubmission>>;
  currency: Currency;
}

function toSummary(row: repo.SubmissionRow, extras: Extras): SubmissionSummary {
  const cents = (kind: 'available' | 'pending') =>
    extras.earnings.find((item) => item.submissionId === row.id && item.kind === kind)
      ?.totalCents ?? 0;
  return {
    id: row.id,
    campaignId: row.campaignId,
    title: row.videoTitle,
    coverImageUrl: row.coverImageUrl,
    url: row.url,
    platform: row.platform,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    views: extras.views.get(row.id) ?? null,
    earnedCents: cents('available'),
    pendingCents: cents('pending'),
    currency: extras.currency,
    countingEndsAt: row.countingEndsAt?.toISOString() ?? null,
    rejectionReason: showsRejection(row.status) ? row.rejectionReasonCode : null,
  };
}

async function extrasFor(db: Database, userId: string, ids: string[]): Promise<Extras> {
  const [views, earnings] = await Promise.all([
    repo.latestViews(db, ids),
    repo.earningsBySubmission(db, userId, ids),
  ]);
  // Todo se paga en USD (CLAUDE.md §12).
  return { views, earnings, currency: 'USD' };
}

// ── Lecturas ────────────────────────────────────────────────────────────────

/** «Tus videos» (S4): los de la persona, de uno o de todos sus trabajos. */
export async function listMine(
  db: Database,
  userId: string,
  query: SubmissionListQuery,
): Promise<SubmissionListResponse> {
  const rows = await repo.listByUser(db, {
    userId,
    campaignId: query.campaignId,
    after: decodeCursor(query.cursor),
    limit: query.limit + 1,
  });
  const extras = await extrasFor(
    db,
    userId,
    rows.slice(0, query.limit).map((row) => row.id),
  );
  return pageOf(rows, query.limit, (row) => toSummary(row, extras));
}

/** Un video de la persona, con el motivo si no se aceptó y su apelación (S4·✕, S4·✓). */
export async function getMine(db: Database, userId: string, id: string): Promise<SubmissionDetail> {
  const row = await repo.findOwn(db, userId, id);
  if (!row) throw new AppError('NOT_FOUND', 'Video no encontrado');
  const [campaign, appeal, extras] = await Promise.all([
    repo.findCampaignCard(db, row.campaignId),
    repo.findAppeal(db, row.id),
    extrasFor(db, userId, [row.id]),
  ]);
  if (!campaign) throw new Error('submissions: el video apunta a un trabajo que no existe');
  return {
    ...toSummary(row, { ...extras, currency: campaign.currency }),
    campaign: {
      id: campaign.id,
      title: campaign.title,
      brandName: campaign.brandName,
      imageUrl: campaign.imageUrl,
    },
    rejectionNote: showsRejection(row.status) ? row.rejectionNote : null,
    appeal: appeal
      ? {
          reason: appeal.reason,
          note: appeal.note,
          status: appeal.status,
          createdAt: appeal.createdAt.toISOString(),
          resolvedAt: appeal.resolvedAt?.toISOString() ?? null,
        }
      : null,
    canAppeal: row.status === 'rejected' && !appeal,
  };
}

// ── Subir un video (S4a) ────────────────────────────────────────────────────

/**
 * «Enviar mi video» (S4a). Reglas, en este orden:
 * 1. Cuenta activa; el trabajo existe (`NOT_FOUND`), lo tomó (`CAMPAIGN_NOT_JOINED`) y no terminó
 *    (`CAMPAIGN_ENDED`; un trabajo lleno sí deja subir a quien ya está dentro).
 * 2. El link es de un video de TikTok o Instagram (`SUBMISSION_LINK_INVALID`, S4a·!).
 * 3. Marcó **todas** las reglas del trabajo, ni más ni menos (`SUBMISSION_RULES_NOT_CONFIRMED`,
 *    S4a·!!). Se guarda una copia del texto de cada regla.
 * 4. Tiene conectada la red del link (`SOCIAL_ACCOUNT_REQUIRED` → S4b).
 * 5. El video está entre los de su cuenta (`SUBMISSION_VIDEO_NOT_FOUND`) y se publicó después de
 *    tomar el trabajo (`SUBMISSION_VIDEO_TOO_OLD`) (CLAUDE.md §10.1).
 * 6. Nadie lo envió antes (`SUBMISSION_DUPLICATE`).
 *
 * Queda «En revisión» (`in_review`): la búsqueda en la red ya se hizo al enviarlo, así que pasa
 * por `submitted → in_review` en el mismo momento. Escribe `submission.submitted` en el outbox
 * para la cola de revisión y las notificaciones.
 */
export async function createSubmission(
  db: Database,
  deps: PublishDeps,
  userId: string,
  input: SubmissionCreate,
): Promise<SubmissionCreateResponse> {
  const now = deps.now();
  assertActive(await getAccountHolder(db, userId));

  const campaign = await campaignsRepo.findCampaign(db, input.campaignId, now);
  if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  const member = await campaignsRepo.findMember(db, campaign.id, userId);
  if (member?.status !== 'active') throw new AppError('CAMPAIGN_NOT_JOINED');
  if (jobStatus(campaign, now) === 'ended') throw new AppError('CAMPAIGN_ENDED');

  const link = parseVideoLink(input.url);
  if (!link) throw new AppError('SUBMISSION_LINK_INVALID');

  const rules = await campaignsRepo.listRules(db, campaign.id);
  const confirmed = new Set(input.confirmedRuleIds);
  const ruleIds = new Set(rules.map((rule) => rule.id));
  if (confirmed.size !== ruleIds.size || [...confirmed].some((id) => !ruleIds.has(id))) {
    throw new AppError('SUBMISSION_RULES_NOT_CONFIRMED');
  }

  const account = await socialRepo.findConnected(db, userId, link.platform);
  if (account?.status !== 'active') throw new AppError('SOCIAL_ACCOUNT_REQUIRED');

  // Llamada a la red: fuera de la transacción.
  const video = await deps.social[link.platform].findVideo({
    account: { externalId: account.externalId, tokens: readTokens(deps, account) },
    link,
  });
  if (!video) throw new AppError('SUBMISSION_VIDEO_NOT_FOUND');
  if (video.publishedAt.getTime() < member.joinedAt.getTime()) {
    throw new AppError('SUBMISSION_VIDEO_TOO_OLD');
  }

  try {
    return await db.transaction(async (tx) => {
      if (await repo.findByVideo(tx, link.platform, video.externalVideoId)) {
        throw new AppError('SUBMISSION_DUPLICATE');
      }
      const previous = await repo.countByUser(tx, userId);
      assertTransition('submitted', 'in_review');
      const row = await repo.insertSubmission(tx, {
        campaignId: campaign.id,
        userId,
        socialAccountId: account.id,
        url: link.url,
        platform: link.platform,
        externalVideoId: video.externalVideoId,
        videoTitle: video.title,
        videoDescription: video.description,
        coverImageUrl: video.coverImageUrl,
        durationSeconds: video.durationSeconds,
        videoPublishedAt: video.publishedAt,
        checklistConfirmed: rules.map((rule) => ({ rule_id: rule.id, text: rule.text })),
        status: 'in_review',
        createdAt: now,
        updatedAt: now,
      });
      await repo.insertOutbox(tx, 'submission.submitted', {
        submission_id: row.id,
        user_id: userId,
        campaign_id: campaign.id,
      });
      return {
        submission: toSummary(row, { views: new Map(), earnings: [], currency: campaign.currency }),
        isFirstSubmission: previous === 0,
      };
    });
  } catch (error) {
    // Dos envíos del mismo video a la vez: la base no deja guardar el segundo.
    if (isUniqueViolation(error)) throw new AppError('SUBMISSION_DUPLICATE');
    throw error;
  }
}

// ── Pide otra revisión (S4·?) ───────────────────────────────────────────────

/**
 * «Pedir otra revisión»: solo un video «No se aceptó» (`rejected`) y **una vez por video**
 * (`APPEAL_NOT_ALLOWED`). Pasa a `appealed` («Lo revisamos otra vez», S4·✓).
 */
export async function appealSubmission(
  db: Database,
  userId: string,
  id: string,
  input: AppealCreate,
): Promise<SubmissionDetail> {
  assertActive(await getAccountHolder(db, userId));
  await db.transaction(async (tx) => {
    const row = await repo.findOwn(tx, userId, id, { lock: true });
    if (!row) throw new AppError('NOT_FOUND', 'Video no encontrado');
    if (row.status !== 'rejected' || (await repo.findAppeal(tx, row.id))) {
      throw new AppError('APPEAL_NOT_ALLOWED');
    }
    assertTransition(row.status, 'appealed');
    await repo.updateSubmission(tx, row.id, { status: 'appealed' });
    await repo.insertAppeal(tx, {
      submissionId: row.id,
      reason: input.reason,
      note: input.note ? input.note : null,
    });
    await repo.insertOutbox(tx, 'submission.appealed', {
      submission_id: row.id,
      user_id: userId,
      campaign_id: row.campaignId,
    });
  });
  return getMine(db, userId, id);
}
