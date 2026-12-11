import {
  ledgerAccounts,
  ledgerEntries,
  ledgerTransactions,
  outboxEvents,
  payouts,
  providerEvents,
} from '@billete/db';
import {
  PAYOUT_STATUSES,
  balanceSchema,
  movementsPageSchema,
  payoutAccountSchema,
  payoutSchema,
  payoutsPageSchema,
  type PayoutMethod,
} from '@billete/shared';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  FAKE_SIGNATURE_HEADER,
  fakeProviderRef,
  fakeWebhookBody,
  signFakeWebhook,
} from '../../providers/payouts';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';
import { PAYOUT_TRANSITIONS, assertTransition, canTransition } from './state';

const KYC = {
  legal_name: 'María José González',
  document_number: 'V-27.418.553',
  city: 'Caracas',
  address: 'Av. Francisco de Miranda, Edif. Sol',
};

let bed: MoneyTestbed;

beforeAll(async () => {
  bed = await createMoneyTestbed();
});

afterAll(async () => {
  await bed.close();
});

/** Persona lista para retirar: con dinero, «Tus datos» y una cuenta para cobrar. */
async function readyToWithdraw(options: {
  cents: number;
  method?: PayoutMethod;
  kyc?: boolean;
}): Promise<{ userId: string; token: string; accountId: string }> {
  const userId = await bed.createUser('VE');
  const token = await bed.sessionFor(userId);
  if (options.cents > 0) await bed.fund(userId, options.cents);
  if (options.kyc !== false) {
    expect((await bed.call('PUT', '/v1/me/kyc', { token, body: KYC })).status).toBe(200);
  }
  const method = options.method ?? 'paypal';
  const res = await bed.call('POST', '/v1/me/payout-accounts', {
    token,
    body: {
      method,
      destination: method === 'paypal' ? 'maria.gonzalez@gmail.com' : '382914557',
    },
    idempotencyKey: newKey(),
  });
  expect(res.status).toBe(201);
  return { userId, token, accountId: payoutAccountSchema.parse(await res.json()).id };
}

async function balanceOf(token: string) {
  return balanceSchema.parse(await (await bed.call('GET', '/v1/me/balance', { token })).json());
}

async function systemBalance(kind: 'payout_clearing' | 'fees' | 'external'): Promise<number> {
  const [row] = await bed.db
    .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
    .from(ledgerEntries)
    .innerJoin(ledgerAccounts, eq(ledgerAccounts.id, ledgerEntries.accountId))
    .where(and(eq(ledgerAccounts.kind, kind), isNull(ledgerAccounts.ownerId)));
  return row?.total ?? 0;
}

async function ledgerTypesFor(payoutId: string): Promise<string[]> {
  const rows = await bed.db
    .select({ type: ledgerTransactions.type })
    .from(ledgerTransactions)
    .where(eq(ledgerTransactions.referenceId, payoutId))
    .orderBy(ledgerTransactions.createdAt, ledgerTransactions.id);
  return rows.map((row) => row.type).sort();
}

function webhook(
  method: PayoutMethod,
  event: Parameters<typeof fakeWebhookBody>[0],
  signature?: string,
) {
  const body = fakeWebhookBody(event);
  return bed.app.request(`/v1/webhooks/${method}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [FAKE_SIGNATURE_HEADER]: signature ?? signFakeWebhook(body),
    },
    body,
  });
}

async function withdraw(
  token: string,
  body: { payout_account_id: string; amount_cents: number },
  key = newKey(),
) {
  return bed.call('POST', '/v1/payouts', { token, body, idempotencyKey: key });
}

describe('máquina de estados del retiro', () => {
  it('solo permite las transiciones de CLAUDE.md §9', () => {
    const allowed = PAYOUT_STATUSES.flatMap((from) =>
      PAYOUT_STATUSES.filter((to) => canTransition(from, to)).map((to) => `${from}→${to}`),
    );
    expect(allowed).toEqual([
      'requested→processing',
      'processing→completed',
      'processing→failed',
      'failed→reversed',
    ]);
    expect(Object.keys(PAYOUT_TRANSITIONS).sort()).toEqual([...PAYOUT_STATUSES].sort());
    expect(() => assertTransition('completed', 'reversed')).toThrow(/completed → reversed/);
    expect(() => assertTransition('requested', 'completed')).toThrow();
  });
});

describe('POST /v1/payouts: reglas', () => {
  it('pide sesión e Idempotency-Key', async () => {
    expect((await bed.call('POST', '/v1/payouts', { body: {} })).status).toBe(401);
    const { token, accountId } = await readyToWithdraw({ cents: 2000 });
    const res = await bed.call('POST', '/v1/payouts', {
      token,
      body: { payout_account_id: accountId, amount_cents: 1000 },
    });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('sin «Tus datos»: KYC_REQUIRED', async () => {
    const { token, accountId } = await readyToWithdraw({ cents: 2000, kyc: false });
    const res = await withdraw(token, { payout_account_id: accountId, amount_cents: 1000 });
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('KYC_REQUIRED');
  });

  it('bajo el mínimo ($10): PAYOUT_BELOW_MINIMUM', async () => {
    const { token, accountId } = await readyToWithdraw({ cents: 2000 });
    const res = await withdraw(token, { payout_account_id: accountId, amount_cents: 999 });
    expect(res.status).toBe(422);
    expect(await errorCode(res)).toBe('PAYOUT_BELOW_MINIMUM');
  });

  it('más de lo que tiene: INSUFFICIENT_FUNDS, y no se mueve nada', async () => {
    const { token, accountId } = await readyToWithdraw({ cents: 1500 });
    const res = await withdraw(token, { payout_account_id: accountId, amount_cents: 1501 });
    expect(res.status).toBe(422);
    expect(await errorCode(res)).toBe('INSUFFICIENT_FUNDS');
    expect((await balanceOf(token)).available_cents).toBe(1500);
  });

  it('con una cuenta para cobrar de otra persona: NOT_FOUND', async () => {
    const other = await readyToWithdraw({ cents: 0 });
    const { token } = await readyToWithdraw({ cents: 2000 });
    const res = await withdraw(token, { payout_account_id: other.accountId, amount_cents: 1000 });
    expect(res.status).toBe(404);
  });

  it('montos con decimales o negativos no pasan la validación', async () => {
    const { token, accountId } = await readyToWithdraw({ cents: 2000 });
    for (const amount of [10.5, -1000, 0]) {
      const res = await withdraw(token, { payout_account_id: accountId, amount_cents: amount });
      expect(res.status).toBe(400);
    }
  });
});

describe('retiro a PayPal que llega bien', () => {
  let ctx: Awaited<ReturnType<typeof readyToWithdraw>>;
  let payoutId: string;
  const key = newKey();

  beforeAll(async () => {
    bed.outcome.next = 'processing';
    ctx = await readyToWithdraw({ cents: 2250 });
  });

  it('mueve «Tu dinero» a payout_clearing y lo manda al proveedor', async () => {
    const clearingBefore = await systemBalance('payout_clearing');
    const res = await withdraw(
      ctx.token,
      { payout_account_id: ctx.accountId, amount_cents: 2250 },
      key,
    );
    expect(res.status).toBe(201);
    const payout = payoutSchema.parse(await res.json());
    payoutId = payout.id;
    expect(payout).toMatchObject({
      status: 'requested',
      method: 'paypal',
      destination_masked: 'm•••@gmail.com',
      amount_cents: 2250,
      fee_cents: 0,
      net_cents: 2250,
      eta_text_key: 'payouts:eta_one_to_two_days',
    });
    expect(JSON.stringify(payout)).not.toContain('gonzalez');

    const current = payoutSchema.parse(
      await (await bed.call('GET', `/v1/payouts/${payoutId}`, { token: ctx.token })).json(),
    );
    expect(current.status).toBe('processing');

    const [row] = await bed.db.select().from(payouts).where(eq(payouts.id, payoutId));
    expect(row?.providerRef).toBe(fakeProviderRef('paypal', payoutId));

    const balance = await balanceOf(ctx.token);
    expect(balance).toMatchObject({
      available_cents: 0,
      notice: 'payout_in_flight',
      latest_payout_id: payoutId,
      can_withdraw: false,
    });
    expect((await systemBalance('payout_clearing')) - clearingBefore).toBe(2250);
    expect(await ledgerTypesFor(payoutId)).toEqual(['payout']);

    const events = await bed.db
      .select({ type: outboxEvents.type })
      .from(outboxEvents)
      .where(sql`${outboxEvents.payload}->>'payout_id' = ${payoutId}`);
    expect(events.map((event) => event.type)).toEqual(['payout.requested']);
  });

  it('doble envío con la misma clave: la misma respuesta y el dinero sale una sola vez', async () => {
    const replay = await withdraw(
      ctx.token,
      { payout_account_id: ctx.accountId, amount_cents: 2250 },
      key,
    );
    expect(replay.status).toBe(201);
    expect(replay.headers.get('idempotent-replayed')).toBe('true');
    expect(payoutSchema.parse(await replay.json()).id).toBe(payoutId);
    expect(await bed.db.select().from(payouts).where(eq(payouts.userId, ctx.userId))).toHaveLength(
      1,
    );
    expect((await balanceOf(ctx.token)).available_cents).toBe(0);
  });

  it('webhook con firma mala: WEBHOOK_SIGNATURE_INVALID y no se guarda nada', async () => {
    const event = {
      id: 'evt-firma-mala',
      type: 'payout.completed',
      providerRef: fakeProviderRef('paypal', payoutId),
    };
    const forged = await webhook('paypal', event, signFakeWebhook('{}'));
    expect(forged.status).toBe(401);
    expect(await errorCode(forged)).toBe('WEBHOOK_SIGNATURE_INVALID');

    const wrongSecret = await webhook(
      'paypal',
      event,
      signFakeWebhook(fakeWebhookBody(event), { secret: 'otro-secreto' }),
    );
    expect(wrongSecret.status).toBe(401);

    const old = await webhook(
      'paypal',
      event,
      signFakeWebhook(fakeWebhookBody(event), { now: new Date(Date.now() - 60 * 60 * 1000) }),
    );
    expect(old.status).toBe(401);

    const missing = await bed.app.request('/v1/webhooks/paypal', {
      method: 'POST',
      body: fakeWebhookBody(event),
    });
    expect(missing.status).toBe(401);

    const stored = await bed.db
      .select()
      .from(providerEvents)
      .where(eq(providerEvents.eventId, 'evt-firma-mala'));
    expect(stored).toEqual([]);
  });

  it('webhook bueno: completed, payout_clearing → external y la cuenta queda verificada', async () => {
    const clearingBefore = await systemBalance('payout_clearing');
    const externalBefore = await systemBalance('external');
    const event = {
      id: 'evt-ok-1',
      type: 'payout.completed',
      providerRef: fakeProviderRef('paypal', payoutId),
    };
    const res = await webhook('paypal', event);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, duplicate: false });

    const payout = payoutSchema.parse(
      await (await bed.call('GET', `/v1/payouts/${payoutId}`, { token: ctx.token })).json(),
    );
    expect(payout.status).toBe('completed');
    expect(payout.completed_at).not.toBeNull();
    expect((await systemBalance('payout_clearing')) - clearingBefore).toBe(-2250);
    expect((await systemBalance('external')) - externalBefore).toBe(2250);
    expect(await ledgerTypesFor(payoutId)).toEqual(['payout', 'payout_settlement']);
    expect((await balanceOf(ctx.token)).notice).toBeNull();

    const accounts = await bed.call('GET', '/v1/me/payout-accounts', { token: ctx.token });
    expect(JSON.stringify(await accounts.json())).toMatch(/"verified_at":"20/);

    const [stored] = await bed.db
      .select()
      .from(providerEvents)
      .where(eq(providerEvents.eventId, 'evt-ok-1'));
    expect(stored?.processedAt).not.toBeNull();

    // El mismo aviso otra vez: se reconoce y no se asienta dos veces.
    const again = await webhook('paypal', event);
    expect(await again.json()).toEqual({ received: true, duplicate: true });
    // Otro aviso de lo mismo (otro id): tampoco duplica el dinero.
    expect((await webhook('paypal', { ...event, id: 'evt-ok-2' })).status).toBe(200);
    expect(await ledgerTypesFor(payoutId)).toEqual(['payout', 'payout_settlement']);
  });

  it('«Tus retiros» y «Movimientos» lo muestran', async () => {
    const list = payoutsPageSchema.parse(
      await (await bed.call('GET', '/v1/payouts', { token: ctx.token })).json(),
    );
    expect(list.items.map((item) => [item.id, item.status])).toEqual([[payoutId, 'completed']]);

    const movements = movementsPageSchema.parse(
      await (await bed.call('GET', '/v1/me/movements', { token: ctx.token })).json(),
    );
    expect(movements.items[0]).toMatchObject({
      kind: 'payout',
      amount_cents: -2250,
      payout: { id: payoutId, method: 'paypal', status: 'completed' },
    });
  });

  it('nadie más ve el retiro', async () => {
    const stranger = await bed.sessionFor(await bed.createUser());
    expect((await bed.call('GET', `/v1/payouts/${payoutId}`, { token: stranger })).status).toBe(
      404,
    );
  });
});

describe('retiro a Binance que falla: el dinero vuelve completo', () => {
  let ctx: Awaited<ReturnType<typeof readyToWithdraw>>;
  let payoutId: string;

  beforeAll(async () => {
    bed.outcome.next = 'processing';
    ctx = await readyToWithdraw({ cents: 3000, method: 'binance' });
  });

  it('cobra la comisión de $0.50 aparte y manda el neto', async () => {
    const feesBefore = await systemBalance('fees');
    const res = await withdraw(ctx.token, { payout_account_id: ctx.accountId, amount_cents: 2000 });
    expect(res.status).toBe(201);
    const payout = payoutSchema.parse(await res.json());
    payoutId = payout.id;
    expect(payout).toMatchObject({ amount_cents: 2000, fee_cents: 50, net_cents: 1950 });
    expect((await balanceOf(ctx.token)).available_cents).toBe(1000);
    expect((await systemBalance('fees')) - feesBefore).toBe(50);
    expect(await ledgerTypesFor(payoutId)).toEqual(['fee', 'payout']);
  });

  it('el webhook de fallo pasa a reversed y devuelve los $20.00 (comisión incluida)', async () => {
    const feesBefore = await systemBalance('fees');
    const clearingBefore = await systemBalance('payout_clearing');
    const res = await webhook('binance', {
      id: 'evt-falla-1',
      type: 'payout.failed',
      providerRef: fakeProviderRef('binance', payoutId),
      failureCode: 'destination_not_found',
    });
    expect(res.status).toBe(200);

    const payout = payoutSchema.parse(
      await (await bed.call('GET', `/v1/payouts/${payoutId}`, { token: ctx.token })).json(),
    );
    expect(payout).toMatchObject({ status: 'reversed', failure_code: 'destination_not_found' });
    expect(payout.failed_at).not.toBeNull();
    expect(payout.reversed_at).not.toBeNull();

    const balance = await balanceOf(ctx.token);
    expect(balance).toMatchObject({ available_cents: 3000, notice: 'payout_failed' });
    expect((await systemBalance('fees')) - feesBefore).toBe(-50);
    expect((await systemBalance('payout_clearing')) - clearingBefore).toBe(-1950);
    expect(await ledgerTypesFor(payoutId)).toEqual(['fee', 'payout', 'payout_reversal']);

    const movements = movementsPageSchema.parse(
      await (await bed.call('GET', '/v1/me/movements', { token: ctx.token })).json(),
    );
    expect(movements.items.slice(0, 3).map((item) => [item.kind, item.amount_cents])).toEqual([
      ['payout_reversal', 2000],
      ['payout_fee', -50],
      ['payout', -1950],
    ]);
    expect(movements.items[0]?.payout).toMatchObject({
      status: 'reversed',
      failure_code: 'destination_not_found',
    });

    // Un «completed» tarde para un retiro ya devuelto no se aplica: queda anotado el error.
    await webhook('binance', {
      id: 'evt-tarde',
      type: 'payout.completed',
      providerRef: fakeProviderRef('binance', payoutId),
    });
    const [late] = await bed.db
      .select()
      .from(providerEvents)
      .where(eq(providerEvents.eventId, 'evt-tarde'));
    expect(late).toMatchObject({ processedAt: null, lastError: 'INVALID_TRANSITION' });
    expect((await balanceOf(ctx.token)).available_cents).toBe(3000);
  });

  it('un evento de un retiro que no existe se guarda, responde 200 y queda sin procesar', async () => {
    const res = await webhook('binance', {
      id: 'evt-desconocido',
      type: 'payout.completed',
      providerRef: 'fake_binance_no-existe',
    });
    expect(res.status).toBe(200);
    const [stored] = await bed.db
      .select()
      .from(providerEvents)
      .where(eq(providerEvents.eventId, 'evt-desconocido'));
    expect(stored).toMatchObject({ processedAt: null, lastError: 'NOT_FOUND', attempts: 1 });
  });
});

describe('proveedor que responde al instante', () => {
  it('completed sin webhook', async () => {
    bed.outcome.next = 'completed';
    const ctx = await readyToWithdraw({ cents: 1000 });
    const res = await withdraw(ctx.token, { payout_account_id: ctx.accountId, amount_cents: 1000 });
    const { id } = payoutSchema.parse(await res.json());
    const payout = payoutSchema.parse(
      await (await bed.call('GET', `/v1/payouts/${id}`, { token: ctx.token })).json(),
    );
    expect(payout.status).toBe('completed');
    bed.outcome.next = 'processing';
  });

  it('failed sin webhook: devuelve el dinero', async () => {
    bed.outcome.next = { failed: 'destination_invalid' };
    const ctx = await readyToWithdraw({ cents: 1200 });
    const res = await withdraw(ctx.token, { payout_account_id: ctx.accountId, amount_cents: 1200 });
    const { id } = payoutSchema.parse(await res.json());
    const payout = payoutSchema.parse(
      await (await bed.call('GET', `/v1/payouts/${id}`, { token: ctx.token })).json(),
    );
    expect(payout).toMatchObject({ status: 'reversed', failure_code: 'destination_invalid' });
    expect((await balanceOf(ctx.token)).available_cents).toBe(1200);
    bed.outcome.next = 'processing';
  });
});

describe('dos retiros a la vez no gastan el mismo dinero', () => {
  it('con claves distintas, solo uno pasa', async () => {
    const ctx = await readyToWithdraw({ cents: 1500 });
    const body = { payout_account_id: ctx.accountId, amount_cents: 1500 };
    const results = await Promise.all([withdraw(ctx.token, body), withdraw(ctx.token, body)]);
    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 422]);
    expect((await balanceOf(ctx.token)).available_cents).toBe(0);
  });
});

describe('ledger después de todo lo anterior', () => {
  it('cada transacción suma 0 y tiene dos entradas o más', async () => {
    const rows = await bed.db
      .select({
        id: ledgerTransactions.id,
        total: sql<number>`sum(${ledgerEntries.amountCents})::int`,
        entries: sql<number>`count(*)::int`,
      })
      .from(ledgerTransactions)
      .innerJoin(ledgerEntries, eq(ledgerEntries.transactionId, ledgerTransactions.id))
      .groupBy(ledgerTransactions.id);
    expect(rows.length).toBeGreaterThan(10);
    for (const row of rows) {
      expect(row.total).toBe(0);
      expect(row.entries).toBeGreaterThanOrEqual(2);
    }
  });

  it('payout_clearing solo guarda lo que sigue en camino', async () => {
    const [inFlight] = await bed.db
      .select({
        total: sql<number>`coalesce(sum(${payouts.amountCents} - ${payouts.feeCents}), 0)::int`,
      })
      .from(payouts)
      .where(sql`${payouts.status} in ('requested', 'processing')`);
    expect(await systemBalance('payout_clearing')).toBe(inFlight?.total);
  });
});
