import type { Database } from '@billete/db';
import {
  AppError,
  type PaginationQuery,
  type Payout,
  type PayoutCreate,
  type PayoutFailureCode,
  type PayoutMethod,
  type PayoutsPage,
} from '@billete/shared';
import { assertActive, getAccountHolder } from '../../lib/account-holder';
import { decodeCursor, pageOf } from '../../lib/date-cursor';
import type { Logger } from '../../lib/logger';
import type { MoneyDeps } from '../../money-deps';
import type { PayoutSendResult } from '../../providers/payouts';
import { isKycVerified } from '../kyc/service';
import * as ledger from '../ledger/service';
import * as accounts from '../payout-accounts/repository';
import * as repo from './repository';
import { assertTransition } from './state';

/**
 * Retiros (CLAUDE.md §9, docs/estados.md). El dinero se mueve en el ledger **en la misma
 * transacción** que el cambio de estado:
 *
 * | Paso                   | Ledger                                                              |
 * | ---------------------- | ------------------------------------------------------------------- |
 * | `requested`            | `payout`: available −neto · payout_clearing +neto                   |
 * |                        | `fee` (si hay comisión): available −comisión · fees +comisión        |
 * | `completed`            | `payout_settlement`: payout_clearing −neto · external +neto          |
 * | `failed` → `reversed`  | `payout_reversal`: payout_clearing −neto · fees −comisión · available +monto |
 *
 * Así, al fallar, la persona recupera **todo** («No perdiste nada»), comisión incluida.
 */

/**
 * Plazo máximo de llegada por método, para «A más tardar el jueves 17» (S5·→).
 * PROVISIONAL: sale de los textos del mapa («Llega en 1 o 2 días», «Llega en minutos»); falta
 * que el equipo lo confirme (pregunta abierta en docs/decisiones.md).
 */
const ETA_MAX_HOURS: Readonly<Record<PayoutMethod, number>> = { paypal: 48, binance: 1 };
const HOUR_MS = 60 * 60 * 1000;

export function toPayoutResponse(view: repo.PayoutView): Payout {
  return {
    id: view.id,
    status: view.status,
    method: view.provider,
    destination_masked: view.destinationMasked,
    currency: view.currency,
    amount_cents: view.amountCents,
    fee_cents: view.feeCents,
    net_cents: view.amountCents - view.feeCents,
    failure_code: view.failureCode,
    eta_text_key: view.etaTextKey,
    expected_by: new Date(
      view.createdAt.getTime() + ETA_MAX_HOURS[view.provider] * HOUR_MS,
    ).toISOString(),
    created_at: view.createdAt.toISOString(),
    completed_at: view.completedAt?.toISOString() ?? null,
    failed_at: view.failedAt?.toISOString() ?? null,
    reversed_at: view.reversedAt?.toISOString() ?? null,
  };
}

export async function getPayout(db: Database, userId: string, id: string): Promise<Payout> {
  const view = await repo.findView(db, userId, id);
  if (!view) throw new AppError('NOT_FOUND');
  return toPayoutResponse(view);
}

export async function listPayouts(
  db: Database,
  userId: string,
  query: PaginationQuery,
): Promise<PayoutsPage> {
  const rows = await repo.listViews(db, userId, {
    after: decodeCursor(query.cursor),
    limit: query.limit + 1,
  });
  return pageOf(rows, query.limit, toPayoutResponse);
}

/**
 * Pide un retiro. Corre dentro de la transacción de `runIdempotent` (la respuesta y el dinero
 * se guardan juntos). Reglas, en este orden:
 * 1. Cuenta activa y «Tus datos» verificados (`KYC_REQUIRED`).
 * 2. La cuenta para cobrar es suya y está activa (`NOT_FOUND`).
 * 3. El método funciona en su país (`PAYOUT_METHOD_NOT_AVAILABLE`).
 * 4. Monto ≥ mínimo del método en el país, y mayor que la comisión (`PAYOUT_BELOW_MINIMUM`).
 * 5. Monto ≤ «Tu dinero», leído con la cuenta bloqueada (`INSUFFICIENT_FUNDS`).
 */
export async function requestPayout(
  tx: Database,
  userId: string,
  idempotencyKey: string,
  input: PayoutCreate,
): Promise<Payout> {
  const holder = await getAccountHolder(tx, userId);
  assertActive(holder);
  if (!(await isKycVerified(tx, userId))) throw new AppError('KYC_REQUIRED');

  const account = await accounts.findOwnAccount(tx, userId, input.payout_account_id);
  if (!account || account.archivedAt) throw new AppError('NOT_FOUND');

  const method = holder.countryCode
    ? (await accounts.findCountryMethods(tx, holder.countryCode)).find(
        (row) => row.method === account.method,
      )
    : undefined;
  if (!method) throw new AppError('PAYOUT_METHOD_NOT_AVAILABLE');

  const feeCents = method.feeCents;
  if (input.amount_cents < method.minPayoutCents || input.amount_cents <= feeCents) {
    throw new AppError('PAYOUT_BELOW_MINIMUM');
  }

  const available = await ledger.lockAvailable(tx, userId);
  if (available.balanceCents < input.amount_cents) throw new AppError('INSUFFICIENT_FUNDS');

  const payout = await repo.insertPayout(tx, {
    userId,
    payoutAccountId: account.id,
    amountCents: input.amount_cents,
    feeCents,
    provider: account.method,
    // Única en toda la tabla: se antepone la persona para que dos claves iguales no choquen.
    idempotencyKey: `${userId}:${idempotencyKey}`,
  });

  const netCents = input.amount_cents - feeCents;
  const reference = { type: 'payout', id: payout.id };
  await ledger.postTransaction(tx, {
    type: 'payout',
    idempotencyKey: `payout:${payout.id}`,
    reference,
    entries: [
      { accountId: available.accountId, amountCents: -netCents },
      { accountId: await ledger.systemAccountId(tx, 'payout_clearing'), amountCents: netCents },
    ],
  });
  if (feeCents > 0) {
    await ledger.postTransaction(tx, {
      type: 'fee',
      idempotencyKey: `fee:${payout.id}`,
      reference,
      entries: [
        { accountId: available.accountId, amountCents: -feeCents },
        { accountId: await ledger.systemAccountId(tx, 'fees'), amountCents: feeCents },
      ],
    });
  }
  await repo.insertOutbox(tx, 'payout.requested', {
    payout_id: payout.id,
    user_id: userId,
    amount_cents: payout.amountCents,
  });

  const view = await repo.findView(tx, userId, payout.id);
  if (!view) throw new Error('payouts: no se encontró el retiro recién creado');
  return toPayoutResponse(view);
}

/** Aplica el resultado del proveedor a un retiro **ya bloqueado** en esta transacción. */
async function applyOutcome(
  tx: Database,
  deps: MoneyDeps,
  payout: repo.PayoutRow,
  outcome: { status: 'completed' } | { status: 'failed'; failureCode: PayoutFailureCode },
): Promise<void> {
  const netCents = payout.amountCents - payout.feeCents;
  const reference = { type: 'payout', id: payout.id };
  const now = deps.now();

  if (outcome.status === 'completed') {
    if (payout.status === 'completed') return; // aviso repetido
    assertTransition(payout.status, 'completed');
    await repo.updatePayout(tx, payout.id, { status: 'completed', completedAt: now });
    await ledger.postTransaction(tx, {
      type: 'payout_settlement',
      idempotencyKey: `payout_settlement:${payout.id}`,
      reference,
      entries: [
        { accountId: await ledger.systemAccountId(tx, 'payout_clearing'), amountCents: -netCents },
        { accountId: await ledger.systemAccountId(tx, 'external'), amountCents: netCents },
      ],
    });
    await accounts.markVerified(tx, payout.payoutAccountId, now);
    await repo.insertOutbox(tx, 'payout.completed', {
      payout_id: payout.id,
      user_id: payout.userId,
      amount_cents: payout.amountCents,
    });
    return;
  }

  if (payout.status === 'failed' || payout.status === 'reversed') return; // aviso repetido
  assertTransition(payout.status, 'failed');
  assertTransition('failed', 'reversed');
  // `failed → reversed` es automático (CLAUDE.md §9): se hacen los dos en la misma transacción.
  await repo.updatePayout(tx, payout.id, {
    status: 'reversed',
    failureCode: outcome.failureCode,
    failedAt: now,
    reversedAt: now,
  });
  const { available } = await ledger.ensureUserAccounts(tx, payout.userId);
  await ledger.postTransaction(tx, {
    type: 'payout_reversal',
    idempotencyKey: `payout_reversal:${payout.id}`,
    reference,
    entries: [
      { accountId: await ledger.systemAccountId(tx, 'payout_clearing'), amountCents: -netCents },
      ...(payout.feeCents > 0
        ? [
            {
              accountId: await ledger.systemAccountId(tx, 'fees'),
              amountCents: -payout.feeCents,
            },
          ]
        : []),
      { accountId: available, amountCents: payout.amountCents },
    ],
  });
  await repo.insertOutbox(tx, 'payout.reversed', {
    payout_id: payout.id,
    user_id: payout.userId,
    amount_cents: payout.amountCents,
    failure_code: outcome.failureCode,
  });
}

/**
 * Manda el retiro al proveedor (job `payouts.process`, CLAUDE.md §10). **Todavía no hay worker**
 * en el repo: la ruta lo llama justo después de confirmar el pedido. Es idempotente: solo toma
 * retiros en `requested`, y el proveedor recibe nuestro id como clave de idempotencia.
 *
 * Si el proveedor no responde, el retiro queda en `processing` sin referencia: lo retomará la
 * reconciliación (`payouts.reconcile`, pendiente).
 */
export async function processPayout(
  db: Database,
  deps: MoneyDeps,
  payoutId: string,
  logger: Logger,
): Promise<void> {
  const claimed = await repo.claimForProcessing(db, payoutId);
  if (!claimed) return;

  const account = await accounts.findAccountById(db, claimed.payoutAccountId);
  if (!account) throw new Error('payouts: el retiro apunta a una cuenta que no existe');

  let result: PayoutSendResult;
  try {
    result = await deps.payoutProviders[claimed.provider].send({
      payoutId: claimed.id,
      amountCents: claimed.amountCents - claimed.feeCents,
      currency: claimed.currency,
      destination: deps.cipher.decrypt(account.destinationEnc),
    });
  } catch (error) {
    // Sin el mensaje del proveedor: puede traer el destino (dato personal).
    logger.warn(
      { payoutId: claimed.id, provider: claimed.provider, errorName: (error as Error).name },
      'el proveedor no aceptó el retiro; queda para la reconciliación',
    );
    return;
  }

  await db.transaction(async (tx) => {
    const payout = await repo.lockById(tx, claimed.id);
    if (!payout) return;
    if (result.providerRef) {
      await repo.updatePayout(tx, payout.id, { providerRef: result.providerRef });
    }
    if (result.status === 'completed') await applyOutcome(tx, deps, payout, result);
    if (result.status === 'failed') await applyOutcome(tx, deps, payout, result);
  });
}

/**
 * Webhook de un proveedor (CLAUDE.md §4): 1) verifica la firma, 2) guarda el evento crudo en
 * `provider_events` (el mismo `event_id` solo una vez), 3) lo procesa. **Sin worker todavía**:
 * se procesa aquí mismo, después de guardarlo; si falla, el evento queda sin `processed_at` y
 * con `last_error` para que lo retome el job `webhooks.process` (pendiente). Siempre responde
 * 200 una vez guardado.
 */
export async function handleWebhook(
  db: Database,
  deps: MoneyDeps,
  method: PayoutMethod,
  rawBody: string,
  headers: Headers,
  logger: Logger,
): Promise<{ duplicate: boolean }> {
  const event = await deps.payoutProviders[method].parseWebhook(rawBody, headers);
  const stored = await repo.insertProviderEvent(db, {
    provider: method,
    eventId: event.eventId,
    eventType: event.eventType,
    payload: event.payload,
  });
  if (!stored) return { duplicate: true };

  try {
    await db.transaction(async (tx) => {
      if (event.outcome === 'ignored') return;
      if (!event.providerRef) throw new AppError('VALIDATION_ERROR', 'Evento sin referencia');
      const payout = await repo.lockByProviderRef(tx, method, event.providerRef);
      if (!payout) throw new AppError('NOT_FOUND', 'Retiro no encontrado para el evento');
      await applyOutcome(
        tx,
        deps,
        payout,
        event.outcome === 'completed'
          ? { status: 'completed' }
          : { status: 'failed', failureCode: event.failureCode ?? 'unknown' },
      );
    });
    await repo.markProviderEventProcessed(db, stored.id);
  } catch (error) {
    const reason = error instanceof AppError ? error.code : 'INTERNAL_ERROR';
    await repo.markProviderEventFailed(db, stored.id, reason);
    logger.warn({ provider: method, eventId: event.eventId, reason }, 'webhook sin procesar');
  }
  return { duplicate: false };
}
