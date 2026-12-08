import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { currencyEnum, payoutMethodEnum, payoutStatusEnum } from './enums';
import { payoutAccounts, users } from './users';

/** Retiros. Estados y movimientos del ledger por estado: `docs/estados.md`. */
export const payouts = pgTable(
  'payouts',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    payoutAccountId: uuid('payout_account_id')
      .notNull()
      .references(() => payoutAccounts.id),
    amountCents: integer('amount_cents').notNull(),
    feeCents: integer('fee_cents').notNull().default(0),
    currency: currencyEnum('currency').notNull().default('USD'),
    status: payoutStatusEnum('status').notNull().default('requested'),
    provider: payoutMethodEnum('provider').notNull(),
    providerRef: text('provider_ref'),
    failureCode: text('failure_code'),
    idempotencyKey: text('idempotency_key').notNull().unique(),
    completedAt: tstz('completed_at'),
    failedAt: tstz('failed_at'),
    reversedAt: tstz('reversed_at'),
    ...timestamps(),
  },
  (t) => [
    index('payouts_user_created_idx').on(t.userId, t.createdAt),
    index('payouts_status_idx').on(t.status),
    uniqueIndex('payouts_provider_ref_unique')
      .on(t.provider, t.providerRef)
      .where(sql`${t.providerRef} IS NOT NULL`),
    check('payouts_amount_positive', sql`${t.amountCents} > 0`),
    check('payouts_fee_non_negative', sql`${t.feeCents} >= 0`),
  ],
).enableRLS();

/**
 * Webhooks crudos de proveedores (PayPal, Binance…). Se guarda el evento, se responde 200 y se
 * procesa en un job. `(provider, event_id)` único: el mismo aviso no se procesa dos veces.
 */
export const providerEvents = pgTable(
  'provider_events',
  {
    id: id(),
    provider: text('provider').notNull(),
    eventId: text('event_id').notNull(),
    eventType: text('event_type'),
    payload: jsonb('payload').notNull(),
    receivedAt: tstz('received_at').notNull().defaultNow(),
    processedAt: tstz('processed_at'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    ...timestamps(),
  },
  (t) => [
    unique('provider_events_provider_event').on(t.provider, t.eventId),
    index('provider_events_unprocessed_idx')
      .on(t.receivedAt)
      .where(sql`${t.processedAt} IS NULL`),
  ],
).enableRLS();
