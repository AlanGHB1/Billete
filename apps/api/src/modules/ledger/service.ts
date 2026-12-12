import type { Database } from '@billete/db';
import type { LedgerTransactionType } from '@billete/shared';
import * as repo from './repository';

/**
 * Reglas del ledger de doble entrada (CLAUDE.md §8, docs/modelo-datos.md › Dinero).
 *
 * - Cada movimiento es una transacción con dos o más entradas, en centavos enteros y sin ceros,
 *   que **suman 0**. Se revisa aquí antes de escribir; la base lo vuelve a revisar al confirmar
 *   (trigger diferido de la migración `0001_ledger_guards`).
 * - Cada transacción tiene una `idempotency_key`: registrar dos veces la misma no duplica nada.
 * - Los saldos se calculan siempre desde las entradas; nunca se guardan a mano.
 *
 * Estas funciones reciben una transacción de base de datos abierta por el servicio que las usa:
 * el movimiento y el cambio que lo causa se confirman juntos o no se confirma ninguno.
 */

export interface LedgerEntryInput {
  accountId: string;
  amountCents: number;
}

export interface PostTransactionInput {
  type: LedgerTransactionType;
  idempotencyKey: string;
  reference?: { type: string; id: string };
  description?: string;
  createdBy?: string;
  entries: readonly LedgerEntryInput[];
}

/** Lanza si las entradas no forman un asiento válido. Error de programación, no de la persona. */
export function assertBalanced(entries: readonly LedgerEntryInput[]): void {
  if (entries.length < 2) throw new Error('ledger: una transacción necesita dos entradas o más');
  let total = 0;
  for (const entry of entries) {
    if (!Number.isSafeInteger(entry.amountCents) || entry.amountCents === 0) {
      throw new Error('ledger: cada entrada es un entero de centavos distinto de 0');
    }
    total += entry.amountCents;
  }
  if (total !== 0) throw new Error(`ledger: las entradas suman ${total}, no 0`);
}

/** Registra un movimiento. Si su `idempotencyKey` ya existe, no hace nada (`created: false`). */
export async function postTransaction(
  tx: Database,
  input: PostTransactionInput,
): Promise<{ id: string; created: boolean }> {
  assertBalanced(input.entries);
  return repo.insertTransaction(tx, {
    type: input.type,
    idempotencyKey: input.idempotencyKey,
    referenceType: input.reference?.type,
    referenceId: input.reference?.id,
    description: input.description,
    createdBy: input.createdBy,
    entries: input.entries,
  });
}

/** Cuentas `available` y `pending` de la persona; las crea si es la primera vez. */
export async function ensureUserAccounts(
  tx: Database,
  userId: string,
): Promise<Record<repo.UserAccountKind, string>> {
  let accounts = await repo.findUserAccounts(tx, userId);
  if (!accounts.available || !accounts.pending) {
    await repo.insertUserAccounts(tx, userId);
    accounts = await repo.findUserAccounts(tx, userId);
  }
  const { available, pending } = accounts;
  if (!available || !pending) throw new Error('ledger: no se pudieron crear las cuentas');
  return { available, pending };
}

export async function systemAccountId(db: Database, kind: repo.SystemAccountKind): Promise<string> {
  const id = await repo.findSystemAccountId(db, kind);
  if (!id) throw new Error(`ledger: falta la cuenta del sistema ${kind} (corre seedBase)`);
  return id;
}

/** Cuenta del presupuesto del trabajo. Sin ella no se puede pagar nada de ese trabajo. */
export async function campaignBudgetAccountId(db: Database, campaignId: string): Promise<string> {
  const id = await repo.findCampaignBudgetAccountId(db, campaignId);
  if (!id) throw new Error('ledger: el trabajo no tiene cuenta de presupuesto');
  return id;
}

/** Saldos de la persona en centavos.
 Si todavía no tiene cuentas, todo es 0. */
export async function userBalances(
  db: Database,
  userId: string,
): Promise<{ availableCents: number; pendingCents: number }> {
  const accounts = await repo.findUserAccounts(db, userId);
  const [availableCents, pendingCents] = await Promise.all([
    accounts.available ? repo.sumAccount(db, accounts.available) : 0,
    accounts.pending ? repo.sumAccount(db, accounts.pending) : 0,
  ]);
  return { availableCents, pendingCents };
}

/**
 * Bloquea «Tu dinero» de la persona hasta el final de la transacción y devuelve su saldo ya
 * bloqueado. Lo usa el retiro para que dos pedidos a la vez no gasten el mismo dinero.
 */
export async function lockAvailable(
  tx: Database,
  userId: string,
): Promise<{ accountId: string; balanceCents: number }> {
  const { available } = await ensureUserAccounts(tx, userId);
  await repo.lockAccount(tx, available);
  return { accountId: available, balanceCents: await repo.sumAccount(tx, available) };
}

export { sumAccountByTypeSince, findUserAccounts } from './repository';
