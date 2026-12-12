import {
  auditLog,
  campaigns,
  ledgerAccounts,
  ledgerEntries,
  ledgerTransactions,
  outboxEvents,
  submissionAppeals,
  submissions,
  viewSnapshots,
  type Database,
  type Transaction,
} from '@billete/db';
import type { SocialPlatform } from '@billete/shared';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type { CursorPosition } from '../../lib/date-cursor';

/** Acceso a datos de los videos enviados (único lugar con sus queries). */

type Db = Database | Transaction;

export type SubmissionRow = typeof submissions.$inferSelect;
export type AppealRow = typeof submissionAppeals.$inferSelect;

/** Cuántos videos envió la persona en total (para «¿es el primero?», S4d). */
export function countByUser(db: Db, userId: string): Promise<number> {
  return db.$count(submissions, eq(submissions.userId, userId));
}

export async function findByVideo(
  db: Db,
  platform: SocialPlatform,
  externalVideoId: string,
): Promise<{ id: string } | undefined> {
  const [row] = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(
      and(eq(submissions.platform, platform), eq(submissions.externalVideoId, externalVideoId)),
    );
  return row;
}

export async function insertSubmission(
  db: Db,
  values: typeof submissions.$inferInsert,
): Promise<SubmissionRow> {
  const [row] = await db.insert(submissions).values(values).returning();
  if (!row) throw new Error('submissions: no se pudo guardar el video');
  return row;
}

/** «Tus videos»: del más nuevo al más viejo, con cursor por fecha e id. */
export function listByUser(
  db: Db,
  input: { userId: string; campaignId?: string; after?: CursorPosition; limit: number },
): Promise<SubmissionRow[]> {
  return db
    .select()
    .from(submissions)
    .where(
      and(
        eq(submissions.userId, input.userId),
        input.campaignId ? eq(submissions.campaignId, input.campaignId) : undefined,
        input.after
          ? sql`(${submissions.createdAt}, ${submissions.id}) < (${input.after.createdAt.toISOString()}::timestamptz, ${input.after.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(desc(submissions.createdAt), desc(submissions.id))
    .limit(input.limit);
}

export async function findOwn(
  db: Db,
  userId: string,
  id: string,
  options: { lock?: boolean } = {},
): Promise<SubmissionRow | undefined> {
  const query = db
    .select()
    .from(submissions)
    .where(and(eq(submissions.id, id), eq(submissions.userId, userId)));
  const [row] = await (options.lock ? query.for('update') : query);
  return row;
}

export async function lockById(db: Db, id: string): Promise<SubmissionRow | undefined> {
  const [row] = await db.select().from(submissions).where(eq(submissions.id, id)).for('update');
  return row;
}

export async function updateSubmission(
  db: Db,
  id: string,
  set: Partial<typeof submissions.$inferInsert>,
): Promise<void> {
  await db.update(submissions).set(set).where(eq(submissions.id, id));
}

/** Lo que se muestra del trabajo en el detalle de un video. */
export async function findCampaignCard(db: Db, campaignId: string) {
  const [row] = await db
    .select({
      id: campaigns.id,
      title: campaigns.title,
      brandName: campaigns.brandName,
      imageUrl: campaigns.imageUrl,
      currency: campaigns.currency,
      payModel: campaigns.payModel,
      rateCents: campaigns.rateCents,
      viewWindowDays: campaigns.viewWindowDays,
    })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  return row;
}

/** La última captura de vistas de cada video. */
export async function latestViews(db: Db, ids: readonly string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .selectDistinctOn([viewSnapshots.submissionId], {
      submissionId: viewSnapshots.submissionId,
      views: viewSnapshots.views,
    })
    .from(viewSnapshots)
    .where(inArray(viewSnapshots.submissionId, [...ids]))
    .orderBy(viewSnapshots.submissionId, desc(viewSnapshots.capturedAt));
  return new Map(rows.map((row) => [row.submissionId, row.views]));
}

/**
 * Dinero de cada video desde el ledger (CLAUDE.md §0.2): lo que hay en las cuentas `available`
 * y `pending` de la persona por asientos que vienen de ese video.
 */
export function earningsBySubmission(db: Db, userId: string, ids: readonly string[]) {
  if (ids.length === 0) return Promise.resolve([]);
  return db
    .select({
      submissionId: ledgerTransactions.referenceId,
      kind: ledgerAccounts.kind,
      totalCents: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int`,
    })
    .from(ledgerEntries)
    .innerJoin(ledgerAccounts, eq(ledgerAccounts.id, ledgerEntries.accountId))
    .innerJoin(ledgerTransactions, eq(ledgerTransactions.id, ledgerEntries.transactionId))
    .where(
      and(
        eq(ledgerTransactions.referenceType, 'submission'),
        inArray(ledgerTransactions.referenceId, [...ids]),
        eq(ledgerAccounts.ownerType, 'user'),
        eq(ledgerAccounts.ownerId, userId),
        inArray(ledgerAccounts.kind, ['available', 'pending']),
      ),
    )
    .groupBy(ledgerTransactions.referenceId, ledgerAccounts.kind);
}

export async function findAppeal(db: Db, submissionId: string): Promise<AppealRow | undefined> {
  const [row] = await db
    .select()
    .from(submissionAppeals)
    .where(eq(submissionAppeals.submissionId, submissionId));
  return row;
}

export async function insertAppeal(
  db: Db,
  values: typeof submissionAppeals.$inferInsert,
): Promise<void> {
  await db.insert(submissionAppeals).values(values);
}

export async function resolveAppeal(
  db: Db,
  submissionId: string,
  set: Pick<typeof submissionAppeals.$inferInsert, 'status' | 'resolvedBy' | 'resolvedAt'>,
): Promise<void> {
  await db
    .update(submissionAppeals)
    .set(set)
    .where(eq(submissionAppeals.submissionId, submissionId));
}

/** Transactional outbox (CLAUDE.md §4): el worker lo despacha. Sin datos personales. */
export async function insertOutbox(
  db: Db,
  type: string,
  payload: Record<string, unknown>,
): Promise<void> {
  await db.insert(outboxEvents).values({ type, payload });
}

/** Registro de las acciones del equipo (CLAUDE.md §13). */
export async function insertAudit(db: Db, values: typeof auditLog.$inferInsert): Promise<void> {
  await db.insert(auditLog).values(values);
}
