import {
  countryPayoutMethods,
  outboxEvents,
  payoutAccounts,
  payouts,
  providerEvents,
  users,
  type Database,
} from '@billete/db';
import type { PayoutMethod } from '@billete/shared';
import { and, desc, eq, sql, type SQL } from 'drizzle-orm';
import type { CursorPosition } from '../../lib/date-cursor';

export type PayoutRow = typeof payouts.$inferSelect;

/** El retiro con lo que hace falta para mostrarlo (destino enmascarado y tiempo de llegada). */
export interface PayoutView extends PayoutRow {
  destinationMasked: string;
  etaTextKey: string | null;
}

function selectViews(db: Database, where: SQL | undefined) {
  return db
    .select({
      payout: payouts,
      destinationMasked: payoutAccounts.destinationMasked,
      etaTextKey: countryPayoutMethods.etaTextKey,
    })
    .from(payouts)
    .innerJoin(payoutAccounts, eq(payoutAccounts.id, payouts.payoutAccountId))
    .innerJoin(users, eq(users.id, payouts.userId))
    .leftJoin(
      countryPayoutMethods,
      and(
        eq(countryPayoutMethods.countryCode, users.countryCode),
        eq(countryPayoutMethods.method, payouts.provider),
      ),
    )
    .where(where)
    .orderBy(desc(payouts.createdAt), desc(payouts.id));
}

type ViewRow = { payout: PayoutRow; destinationMasked: string; etaTextKey: string | null };
const toView = (row: ViewRow): PayoutView => ({
  ...row.payout,
  destinationMasked: row.destinationMasked,
  etaTextKey: row.etaTextKey,
});

export async function findView(
  db: Database,
  userId: string,
  id: string,
): Promise<PayoutView | undefined> {
  const [row] = await selectViews(db, and(eq(payouts.id, id), eq(payouts.userId, userId)));
  return row ? toView(row) : undefined;
}

export async function listViews(
  db: Database,
  userId: string,
  options: { after?: CursorPosition; limit: number },
): Promise<PayoutView[]> {
  const after = options.after
    ? sql`(${payouts.createdAt}, ${payouts.id}) < (${options.after.createdAt.toISOString()}::timestamptz, ${options.after.id}::uuid)`
    : undefined;
  const rows = await selectViews(db, and(eq(payouts.userId, userId), after)).limit(options.limit);
  return rows.map(toView);
}

export async function findLatest(db: Database, userId: string): Promise<PayoutRow | undefined> {
  const [row] = await db
    .select()
    .from(payouts)
    .where(eq(payouts.userId, userId))
    .orderBy(desc(payouts.createdAt), desc(payouts.id))
    .limit(1);
  return row;
}

export async function insertPayout(
  db: Database,
  values: Pick<
    typeof payouts.$inferInsert,
    'userId' | 'payoutAccountId' | 'amountCents' | 'feeCents' | 'provider' | 'idempotencyKey'
  >,
): Promise<PayoutRow> {
  const [row] = await db
    .insert(payouts)
    .values({ ...values, status: 'requested' })
    .returning();
  if (!row) throw new Error('payouts: no se pudo guardar');
  return row;
}

/** Bloquea el retiro hasta el final de la transacción (para cambiar su estado sin carreras). */
export async function lockById(db: Database, id: string): Promise<PayoutRow | undefined> {
  const [row] = await db.select().from(payouts).where(eq(payouts.id, id)).for('update');
  return row;
}

export async function lockByProviderRef(
  db: Database,
  provider: PayoutMethod,
  providerRef: string,
): Promise<PayoutRow | undefined> {
  const [row] = await db
    .select()
    .from(payouts)
    .where(and(eq(payouts.provider, provider), eq(payouts.providerRef, providerRef)))
    .for('update');
  return row;
}

/** `requested → processing` solo si sigue en `requested`: dos procesos no lo toman a la vez. */
export async function claimForProcessing(db: Database, id: string): Promise<PayoutRow | undefined> {
  const [row] = await db
    .update(payouts)
    .set({ status: 'processing' })
    .where(and(eq(payouts.id, id), eq(payouts.status, 'requested')))
    .returning();
  return row;
}

export async function updatePayout(
  db: Database,
  id: string,
  set: Partial<
    Pick<
      PayoutRow,
      'status' | 'providerRef' | 'failureCode' | 'completedAt' | 'failedAt' | 'reversedAt'
    >
  >,
): Promise<void> {
  await db.update(payouts).set(set).where(eq(payouts.id, id));
}

/** Transactional outbox (CLAUDE.md §4): el worker lo despacha (notificaciones). Sin datos personales. */
export async function insertOutbox(
  db: Database,
  type: string,
  payload: Record<string, unknown>,
): Promise<void> {
  await db.insert(outboxEvents).values({ type, payload });
}

/** Guarda el webhook crudo. `false` si ese evento ya había llegado. */
export async function insertProviderEvent(
  db: Database,
  values: { provider: string; eventId: string; eventType: string; payload: unknown },
): Promise<{ id: string } | undefined> {
  const [row] = await db
    .insert(providerEvents)
    .values(values)
    .onConflictDoNothing()
    .returning({ id: providerEvents.id });
  return row;
}

export async function markProviderEventProcessed(db: Database, id: string): Promise<void> {
  await db
    .update(providerEvents)
    .set({
      processedAt: new Date(),
      attempts: sql`${providerEvents.attempts} + 1`,
      lastError: null,
    })
    .where(eq(providerEvents.id, id));
}

export async function markProviderEventFailed(
  db: Database,
  id: string,
  error: string,
): Promise<void> {
  await db
    .update(providerEvents)
    .set({ attempts: sql`${providerEvents.attempts} + 1`, lastError: error })
    .where(eq(providerEvents.id, id));
}
