import {
  campaigns,
  ledgerEntries,
  ledgerTransactions,
  payouts,
  submissions,
  type Database,
} from '@billete/db';
import type { LedgerTransactionType } from '@billete/shared';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { CursorPosition } from '../../lib/date-cursor';

/** Un movimiento de una cuenta: lo que una transacción del ledger le sumó o restó. */
export interface AccountMovementRow {
  id: string;
  type: LedgerTransactionType;
  createdAt: Date;
  amountCents: number;
  referenceType: string | null;
  referenceId: string | null;
}

const amount = sql<number>`sum(${ledgerEntries.amountCents})::int`;

/** Movimientos de la cuenta, del más nuevo al más viejo, paginados por cursor. */
export async function listAccountMovements(
  db: Database,
  accountId: string,
  options: { after?: CursorPosition; limit: number },
): Promise<AccountMovementRow[]> {
  const after = options.after
    ? sql`(${ledgerTransactions.createdAt}, ${ledgerTransactions.id}) < (${options.after.createdAt.toISOString()}::timestamptz, ${options.after.id}::uuid)`
    : undefined;
  return db
    .select({
      id: ledgerTransactions.id,
      type: ledgerTransactions.type,
      createdAt: ledgerTransactions.createdAt,
      amountCents: amount,
      referenceType: ledgerTransactions.referenceType,
      referenceId: ledgerTransactions.referenceId,
    })
    .from(ledgerEntries)
    .innerJoin(ledgerTransactions, eq(ledgerTransactions.id, ledgerEntries.transactionId))
    .where(and(eq(ledgerEntries.accountId, accountId), after))
    .groupBy(ledgerTransactions.id)
    .having(sql`sum(${ledgerEntries.amountCents}) <> 0`)
    .orderBy(desc(ledgerTransactions.createdAt), desc(ledgerTransactions.id))
    .limit(options.limit);
}

/** Dinero de la cuenta agrupado por video (`reference_type = 'submission'`), sin los que dan 0. */
export async function sumAccountBySubmission(
  db: Database,
  accountId: string,
): Promise<{ submissionId: string; amountCents: number }[]> {
  const rows = await db
    .select({ submissionId: ledgerTransactions.referenceId, amountCents: amount })
    .from(ledgerEntries)
    .innerJoin(ledgerTransactions, eq(ledgerTransactions.id, ledgerEntries.transactionId))
    .where(
      and(
        eq(ledgerEntries.accountId, accountId),
        eq(ledgerTransactions.referenceType, 'submission'),
      ),
    )
    .groupBy(ledgerTransactions.referenceId)
    .having(sql`sum(${ledgerEntries.amountCents}) <> 0`);
  return rows.flatMap((row) =>
    row.submissionId ? [{ submissionId: row.submissionId, amountCents: row.amountCents }] : [],
  );
}

export async function findSubmissionsWithCampaign(db: Database, ids: readonly string[]) {
  if (ids.length === 0) return [];
  return db
    .select({
      id: submissions.id,
      campaignId: submissions.campaignId,
      campaignTitle: campaigns.title,
      videoTitle: submissions.videoTitle,
      status: submissions.status,
      countingEndsAt: submissions.countingEndsAt,
      earningsFrozen: submissions.earningsFrozen,
    })
    .from(submissions)
    .innerJoin(campaigns, eq(campaigns.id, submissions.campaignId))
    .where(inArray(submissions.id, [...ids]))
    .orderBy(asc(submissions.countingEndsAt), asc(submissions.id));
}

export async function findPayoutSummaries(db: Database, ids: readonly string[]) {
  if (ids.length === 0) return [];
  return db
    .select({
      id: payouts.id,
      method: payouts.provider,
      status: payouts.status,
      failureCode: payouts.failureCode,
    })
    .from(payouts)
    .where(inArray(payouts.id, [...ids]));
}
