import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { id, timestamps } from './_columns';
import {
  currencyEnum,
  ledgerAccountKindEnum,
  ledgerOwnerTypeEnum,
  ledgerTransactionTypeEnum,
} from './enums';
import { users } from './users';

/**
 * Ledger de doble entrada (§8). El saldo de una cuenta = suma de sus `ledger_entries`.
 * Nunca se guarda un saldo «a mano».
 *
 * Reglas que **también** hace cumplir la base de datos (migración `ledger_guards`):
 * - las entradas de cada transacción suman 0, y cada transacción tiene al menos dos;
 * - transacciones y entradas no se editan ni se borran: un error se corrige con otra
 *   transacción (`payout_reversal`, `earning_reversal`, `adjustment`).
 */
export const ledgerAccounts = pgTable(
  'ledger_accounts',
  {
    id: id(),
    ownerType: ledgerOwnerTypeEnum('owner_type').notNull(),
    /** `users.id` o `campaigns.id`. Vacío en las cuentas del sistema. */
    ownerId: uuid('owner_id'),
    kind: ledgerAccountKindEnum('kind').notNull(),
    currency: currencyEnum('currency').notNull().default('USD'),
    ...timestamps(),
  },
  (t) => [
    unique('ledger_accounts_owner_kind_currency')
      .on(t.ownerType, t.ownerId, t.kind, t.currency)
      .nullsNotDistinct(),
    check(
      'ledger_accounts_owner_id_present',
      sql`(${t.ownerType} = 'system') = (${t.ownerId} IS NULL)`,
    ),
    check(
      'ledger_accounts_kind_matches_owner',
      sql`(${t.ownerType} = 'user' AND ${t.kind} IN ('available', 'pending'))
        OR (${t.ownerType} = 'campaign' AND ${t.kind} = 'campaign_budget')
        OR (${t.ownerType} = 'system' AND ${t.kind} IN ('payout_clearing', 'fees', 'external'))`,
    ),
  ],
).enableRLS();

/**
 * Un movimiento de dinero. `idempotency_key` evita registrar dos veces lo mismo (ej.
 * `earning_release:<submission_id>`). `reference_*` apunta a lo que lo causó.
 */
export const ledgerTransactions = pgTable(
  'ledger_transactions',
  {
    id: id(),
    type: ledgerTransactionTypeEnum('type').notNull(),
    referenceType: text('reference_type'),
    referenceId: uuid('reference_id'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    /** Motivo. Obligatorio en los ajustes manuales. */
    description: text('description'),
    /** Quién lo hizo desde el panel. Vacío si lo hizo un job. */
    createdBy: uuid('created_by').references(() => users.id),
    ...timestamps(),
  },
  (t) => [
    index('ledger_transactions_reference_idx').on(t.referenceType, t.referenceId),
    check(
      'ledger_transactions_adjustment_is_explained',
      sql`${t.type} <> 'adjustment' OR (${t.createdBy} IS NOT NULL AND ${t.description} IS NOT NULL)`,
    ),
  ],
).enableRLS();

/** Cada línea de una transacción: `+` entra a la cuenta, `−` sale. */
export const ledgerEntries = pgTable(
  'ledger_entries',
  {
    id: id(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => ledgerTransactions.id),
    accountId: uuid('account_id')
      .notNull()
      .references(() => ledgerAccounts.id),
    amountCents: integer('amount_cents').notNull(),
    ...timestamps(),
  },
  (t) => [
    index('ledger_entries_account_idx').on(t.accountId),
    index('ledger_entries_transaction_idx').on(t.transactionId),
    check('ledger_entries_amount_not_zero', sql`${t.amountCents} <> 0`),
  ],
).enableRLS();
