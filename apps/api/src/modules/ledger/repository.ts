import { ledgerAccounts, ledgerEntries, ledgerTransactions, type Database } from '@billete/db';
import type { LedgerTransactionType } from '@billete/shared';
import { and, eq, gte, inArray, isNull, sql } from 'drizzle-orm';

/**
 * Acceso a datos del ledger (único lugar con sus queries). Las funciones reciben la base o una
 * transacción abierta por el servicio: `Database` acepta las dos.
 */

export type UserAccountKind = 'available' | 'pending';
export type SystemAccountKind = 'payout_clearing' | 'fees' | 'external';

const sumCents = sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int`;

/** Cuentas `available` y `pending` de la persona (pueden no existir todavía). */
export async function findUserAccounts(
  db: Database,
  userId: string,
): Promise<Partial<Record<UserAccountKind, string>>> {
  const rows = await db
    .select({ id: ledgerAccounts.id, kind: ledgerAccounts.kind })
    .from(ledgerAccounts)
    .where(
      and(
        eq(ledgerAccounts.ownerType, 'user'),
        eq(ledgerAccounts.ownerId, userId),
        inArray(ledgerAccounts.kind, ['available', 'pending']),
        eq(ledgerAccounts.currency, 'USD'),
      ),
    );
  const result: Partial<Record<UserAccountKind, string>> = {};
  for (const row of rows) {
    if (row.kind === 'available' || row.kind === 'pending') result[row.kind] = row.id;
  }
  return result;
}

/** Crea las cuentas que falten (idempotente: la base no deja repetir dueño + tipo). */
export async function insertUserAccounts(db: Database, userId: string): Promise<void> {
  await db
    .insert(ledgerAccounts)
    .values(
      (['available', 'pending'] as const).map((kind) => ({
        ownerType: 'user' as const,
        ownerId: userId,
        kind,
      })),
    )
    .onConflictDoNothing();
}

export async function findSystemAccountId(
  db: Database,
  kind: SystemAccountKind,
): Promise<string | undefined> {
  const [row] = await db
    .select({ id: ledgerAccounts.id })
    .from(ledgerAccounts)
    .where(
      and(
        eq(ledgerAccounts.ownerType, 'system'),
        isNull(ledgerAccounts.ownerId),
        eq(ledgerAccounts.kind, kind),
        eq(ledgerAccounts.currency, 'USD'),
      ),
    );
  return row?.id;
}

/** Cuenta `campaign_budget` del trabajo (de ahí sale lo que gana cada persona). */
export async function findCampaignBudgetAccountId(
  db: Database,
  campaignId: string,
): Promise<string | undefined> {
  const [row] = await db
    .select({ id: ledgerAccounts.id })
    .from(ledgerAccounts)
    .where(
      and(
        eq(ledgerAccounts.ownerType, 'campaign'),
        eq(ledgerAccounts.ownerId, campaignId),
        eq(ledgerAccounts.kind, 'campaign_budget'),
        eq(ledgerAccounts.currency, 'USD'),
      ),
    );
  return row?.id;
}

/**
 * Bloquea la fila de la cuenta hasta el final de la transacción (`SELECT … FOR UPDATE`). Dos
 * retiros a la vez de la misma persona esperan uno al otro: así no se gasta dos veces el saldo.
 */
export async function lockAccount(db: Database, accountId: string): Promise<void> {
  await db
    .select({ id: ledgerAccounts.id })
    .from(ledgerAccounts)
    .where(eq(ledgerAccounts.id, accountId))
    .for('update');
}

/** Saldo = suma de las entradas de la cuenta (CLAUDE.md §8). */
export async function sumAccount(db: Database, accountId: string): Promise<number> {
  const [row] = await db
    .select({ total: sumCents })
    .from(ledgerEntries)
    .where(eq(ledgerEntries.accountId, accountId));
  return row?.total ?? 0;
}

/** Suma de lo que entró a la cuenta por un tipo de movimiento desde una fecha. */
export async function sumAccountByTypeSince(
  db: Database,
  accountId: string,
  type: LedgerTransactionType,
  since: Date,
): Promise<number> {
  const [row] = await db
    .select({ total: sumCents })
    .from(ledgerEntries)
    .innerJoin(ledgerTransactions, eq(ledgerTransactions.id, ledgerEntries.transactionId))
    .where(
      and(
        eq(ledgerEntries.accountId, accountId),
        eq(ledgerTransactions.type, type),
        gte(ledgerTransactions.createdAt, since),
      ),
    );
  return row?.total ?? 0;
}

export async function insertTransaction(
  db: Database,
  input: {
    type: LedgerTransactionType;
    idempotencyKey: string;
    referenceType?: string;
    referenceId?: string;
    description?: string;
    createdBy?: string;
    entries: readonly { accountId: string; amountCents: number }[];
  },
): Promise<{ id: string; created: boolean }> {
  const [row] = await db
    .insert(ledgerTransactions)
    .values({
      type: input.type,
      idempotencyKey: input.idempotencyKey,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      description: input.description,
      createdBy: input.createdBy,
    })
    .onConflictDoNothing({ target: ledgerTransactions.idempotencyKey })
    .returning({ id: ledgerTransactions.id });

  if (!row) {
    // Ya estaba registrada (reintento de un job o de un webhook): no se asienta dos veces.
    const [existing] = await db
      .select({ id: ledgerTransactions.id })
      .from(ledgerTransactions)
      .where(eq(ledgerTransactions.idempotencyKey, input.idempotencyKey));
    if (!existing) throw new Error('ledger: no se pudo registrar la transacción');
    return { id: existing.id, created: false };
  }

  await db.insert(ledgerEntries).values(
    input.entries.map((entry) => ({
      transactionId: row.id,
      accountId: entry.accountId,
      amountCents: entry.amountCents,
    })),
  );
  return { id: row.id, created: true };
}
