import type { Database } from '@billete/db';
import { AppError, type RejectionReason } from '@billete/shared';
import type { PublishDeps } from '../../publish-deps';
import * as ledger from '../ledger/service';
import * as repo from './repository';
import { assertTransition } from './state';

/**
 * Revisión de videos por el equipo. **Servicio interno, sin ruta pública:** lo usarán el panel
 * (fase 5, `/v1/admin/*` con rol `reviewer`), los tests y el seed. Cada decisión queda en
 * `audit_log` (CLAUDE.md §13) y en el outbox (para notificar), en la misma transacción.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Aceptar: `in_review → counting` o, tras una apelación, `appealed → counting`.
 *
 * - La ventana de conteo dura `view_window_days` desde que empieza. Al aceptar una apelación
 *   empieza el día en que se envió el video («cuenta las vistas desde el día que lo subiste»,
 *   S4·✓). PROVISIONAL: ¿el día que se envió a Billete o el que se publicó? (pregunta #9).
 * - Pago **por video**: se asienta la tarifa como `earning_accrual` (presupuesto del trabajo →
 *   «en camino» de la persona). PROVISIONAL: pregunta #21. El pago por vistas lo asienta el job
 *   `earnings.accrue` con cada captura (pendiente).
 */
export async function acceptSubmission(
  db: Database,
  deps: PublishDeps,
  input: { submissionId: string; reviewerId: string },
): Promise<void> {
  const now = deps.now();
  await db.transaction(async (tx) => {
    const row = await repo.lockById(tx, input.submissionId);
    if (!row) throw new AppError('NOT_FOUND', 'Video no encontrado');
    const from = row.status;
    assertTransition(from, 'counting');
    const campaign = await repo.findCampaignCard(tx, row.campaignId);
    if (!campaign) throw new Error('submissions: el video apunta a un trabajo que no existe');

    const countingStartedAt = from === 'appealed' ? row.createdAt : now;
    const countingEndsAt = new Date(countingStartedAt.getTime() + campaign.viewWindowDays * DAY_MS);
    await repo.updateSubmission(tx, row.id, {
      status: 'counting',
      reviewedBy: input.reviewerId,
      reviewedAt: now,
      countingStartedAt,
      countingEndsAt,
    });
    if (from === 'appealed') {
      await repo.resolveAppeal(tx, row.id, {
        status: 'accepted',
        resolvedBy: input.reviewerId,
        resolvedAt: now,
      });
    }

    if (campaign.payModel === 'per_video') {
      const { pending } = await ledger.ensureUserAccounts(tx, row.userId);
      await ledger.postTransaction(tx, {
        type: 'earning_accrual',
        idempotencyKey: `earning_accrual:per_video:${row.id}`,
        reference: { type: 'submission', id: row.id },
        createdBy: input.reviewerId,
        entries: [
          {
            accountId: await ledger.campaignBudgetAccountId(tx, campaign.id),
            amountCents: -campaign.rateCents,
          },
          { accountId: pending, amountCents: campaign.rateCents },
        ],
      });
    }

    await repo.insertAudit(tx, {
      actorId: input.reviewerId,
      action: 'submission.accept',
      entityType: 'submission',
      entityId: row.id,
      before: { status: from },
      after: { status: 'counting', counting_ends_at: countingEndsAt.toISOString() },
    });
    await repo.insertOutbox(tx, 'submission.accepted', {
      submission_id: row.id,
      user_id: row.userId,
      campaign_id: row.campaignId,
    });
  });
}

/**
 * No aceptar: `in_review → rejected` (se puede apelar una vez) o, tras una apelación,
 * `appealed → rejected_final`. Con el motivo `other` la nota es obligatoria (es lo que lee la
 * persona en S4·✕).
 */
export async function rejectSubmission(
  db: Database,
  deps: PublishDeps,
  input: { submissionId: string; reviewerId: string; reason: RejectionReason; note?: string },
): Promise<void> {
  const note = input.note?.trim() ? input.note.trim() : null;
  if (input.reason === 'other' && !note) {
    throw new AppError('VALIDATION_ERROR', 'El motivo «other» necesita una nota');
  }
  const now = deps.now();
  await db.transaction(async (tx) => {
    const row = await repo.lockById(tx, input.submissionId);
    if (!row) throw new AppError('NOT_FOUND', 'Video no encontrado');
    const from = row.status;
    const to = from === 'appealed' ? 'rejected_final' : 'rejected';
    assertTransition(from, to);

    await repo.updateSubmission(tx, row.id, {
      status: to,
      rejectionReasonCode: input.reason,
      rejectionNote: note,
      reviewedBy: input.reviewerId,
      reviewedAt: now,
    });
    if (from === 'appealed') {
      await repo.resolveAppeal(tx, row.id, {
        status: 'rejected',
        resolvedBy: input.reviewerId,
        resolvedAt: now,
      });
    }
    await repo.insertAudit(tx, {
      actorId: input.reviewerId,
      action: 'submission.reject',
      entityType: 'submission',
      entityId: row.id,
      before: { status: from },
      after: { status: to, rejection_reason_code: input.reason },
    });
    await repo.insertOutbox(tx, 'submission.rejected', {
      submission_id: row.id,
      user_id: row.userId,
      campaign_id: row.campaignId,
    });
  });
}
