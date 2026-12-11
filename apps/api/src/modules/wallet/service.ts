import type { Database } from '@billete/db';
import type {
  Balance,
  LedgerTransactionType,
  Movement,
  MovementKind,
  MovementsPage,
  PaginationQuery,
  PendingEarnings,
  WalletNotice,
} from '@billete/shared';
import { getAccountHolder } from '../../lib/account-holder';
import { decodeCursor, pageOf } from '../../lib/date-cursor';
import type { MoneyDeps } from '../../money-deps';
import * as ledger from '../ledger/service';
import * as accounts from '../payout-accounts/repository';
import * as payoutsRepo from '../payouts/repository';
import { IN_FLIGHT_STATUSES } from '../payouts/state';
import * as repo from './repository';

/**
 * «Mi dinero» (S5): todo sale del ledger y lo calcula el servidor (CLAUDE.md §0.2, §0.3, §11).
 */

/**
 * «+$X esta semana»: lo que pasó a «Tu dinero» por videos (`earning_release`) en los últimos
 * 7 días corridos. PROVISIONAL: el mapa no dice si es la semana del calendario ni si cuenta lo
 * que sigue en camino (pregunta abierta en docs/decisiones.md).
 */
const THIS_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export async function getBalance(db: Database, deps: MoneyDeps, userId: string): Promise<Balance> {
  const holder = await getAccountHolder(db, userId);
  const { availableCents, pendingCents } = await ledger.userBalances(db, userId);
  const userAccounts = await ledger.findUserAccounts(db, userId);
  const thisWeekCents = userAccounts.available
    ? await ledger.sumAccountByTypeSince(
        db,
        userAccounts.available,
        'earning_release',
        new Date(deps.now().getTime() - THIS_WEEK_MS),
      )
    : 0;

  // El mínimo del país: el menor de sus métodos activos (hoy todos piden $10, §17).
  const methods = holder.countryCode
    ? await accounts.findCountryMethods(db, holder.countryCode)
    : [];
  const minPayoutCents =
    methods.length > 0 ? Math.min(...methods.map((method) => method.minPayoutCents)) : null;
  const missingCents = minPayoutCents === null ? 0 : Math.max(0, minPayoutCents - availableCents);

  const latest = await payoutsRepo.findLatest(db, userId);
  let notice: WalletNotice | null = null;
  if (latest && IN_FLIGHT_STATUSES.includes(latest.status)) notice = 'payout_in_flight';
  if (
    latest?.status === 'reversed' &&
    latest.reversedAt &&
    !(await accounts.hasAccountCreatedAfter(db, userId, latest.reversedAt))
  ) {
    notice = 'payout_failed';
  }

  return {
    currency: 'USD',
    available_cents: availableCents,
    pending_cents: pendingCents,
    this_week_cents: thisWeekCents,
    min_payout_cents: minPayoutCents,
    missing_cents: missingCents,
    pending_covers_missing: missingCents > 0 && pendingCents >= missingCents,
    can_withdraw:
      holder.status === 'active' && minPayoutCents !== null && availableCents >= minPayoutCents,
    notice,
    latest_payout_id: latest?.id ?? null,
  };
}

const MOVEMENT_KIND: Partial<Record<LedgerTransactionType, MovementKind>> = {
  earning_release: 'earning',
  payout: 'payout',
  fee: 'payout_fee',
  payout_reversal: 'payout_reversal',
  adjustment: 'adjustment',
};

/** «Movimientos» de S5: lo que entró y salió de «Tu dinero», del más nuevo al más viejo. */
export async function listMovements(
  db: Database,
  userId: string,
  query: PaginationQuery,
): Promise<MovementsPage> {
  const after = decodeCursor(query.cursor);
  const { available } = await ledger.findUserAccounts(db, userId);
  if (!available) return { items: [], nextCursor: null };

  const rows = await repo.listAccountMovements(db, available, { after, limit: query.limit + 1 });
  const visible = rows.slice(0, query.limit);
  const idsOf = (type: string) =>
    visible.flatMap((row) =>
      row.referenceType === type && row.referenceId ? [row.referenceId] : [],
    );
  const [videos, payoutRows] = await Promise.all([
    repo.findSubmissionsWithCampaign(db, idsOf('submission')),
    repo.findPayoutSummaries(db, idsOf('payout')),
  ]);
  const videoById = new Map(videos.map((video) => [video.id, video]));
  const payoutById = new Map(payoutRows.map((payout) => [payout.id, payout]));

  return pageOf(rows, query.limit, (row): Movement => {
    const video = row.referenceType === 'submission' ? videoById.get(row.referenceId ?? '') : null;
    const payout = row.referenceType === 'payout' ? payoutById.get(row.referenceId ?? '') : null;
    return {
      id: row.id,
      // Otro tipo en «Tu dinero» sería un error de asiento; se muestra como ajuste.
      kind: MOVEMENT_KIND[row.type] ?? 'adjustment',
      amount_cents: row.amountCents,
      currency: 'USD',
      created_at: row.createdAt.toISOString(),
      campaign_title: video?.campaignTitle ?? null,
      video_title: video?.videoTitle ?? null,
      payout: payout
        ? {
            id: payout.id,
            method: payout.method,
            status: payout.status,
            failure_code: payout.failureCode,
          }
        : null,
    };
  });
}

/**
 * «$X en camino · De videos que todavía cuentan vistas»: cuánto tiene en camino cada video y
 * cuándo termina de contar. Ordenado por el que termina primero.
 */
export async function listPendingEarnings(db: Database, userId: string): Promise<PendingEarnings> {
  const { pending } = await ledger.findUserAccounts(db, userId);
  if (!pending) return { items: [], total_cents: 0 };

  const sums = await repo.sumAccountBySubmission(db, pending);
  const amountById = new Map(sums.map((row) => [row.submissionId, row.amountCents]));
  const videos = await repo.findSubmissionsWithCampaign(db, [...amountById.keys()]);
  const items = videos.map((video) => ({
    submission_id: video.id,
    campaign_id: video.campaignId,
    campaign_title: video.campaignTitle,
    video_title: video.videoTitle,
    status: video.status,
    amount_cents: amountById.get(video.id) ?? 0,
    counting_ends_at: video.countingEndsAt?.toISOString() ?? null,
    earnings_frozen: video.earningsFrozen,
  }));
  return { items, total_cents: items.reduce((total, item) => total + item.amount_cents, 0) };
}
