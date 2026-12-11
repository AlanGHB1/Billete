import { ledgerEntries, ledgerTransactions } from '@billete/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, type MoneyTestbed } from '../../test-utils/money';
import {
  assertBalanced,
  ensureUserAccounts,
  postTransaction,
  systemAccountId,
  userBalances,
} from './service';

describe('assertBalanced', () => {
  it('acepta dos o más entradas enteras que suman 0', () => {
    expect(() =>
      assertBalanced([
        { accountId: 'a', amountCents: -1000 },
        { accountId: 'b', amountCents: 950 },
        { accountId: 'c', amountCents: 50 },
      ]),
    ).not.toThrow();
  });

  it('rechaza lo que no cuadra', () => {
    expect(() => assertBalanced([{ accountId: 'a', amountCents: 0 }])).toThrow(/dos entradas/);
    expect(() =>
      assertBalanced([
        { accountId: 'a', amountCents: -100 },
        { accountId: 'b', amountCents: 99 },
      ]),
    ).toThrow(/suman -1/);
    expect(() =>
      assertBalanced([
        { accountId: 'a', amountCents: -0.5 },
        { accountId: 'b', amountCents: 0.5 },
      ]),
    ).toThrow(/entero/);
    expect(() =>
      assertBalanced([
        { accountId: 'a', amountCents: 0 },
        { accountId: 'b', amountCents: 0 },
      ]),
    ).toThrow(/distinto de 0/);
  });
});

describe('postTransaction', () => {
  let bed: MoneyTestbed;

  beforeAll(async () => {
    bed = await createMoneyTestbed();
  });

  afterAll(async () => {
    await bed.close();
  });

  it('la misma idempotency_key no asienta dos veces', async () => {
    const userId = await bed.createUser();
    const post = () =>
      bed.db.transaction(async (tx) => {
        const { available } = await ensureUserAccounts(tx, userId);
        return postTransaction(tx, {
          type: 'payout_reversal',
          idempotencyKey: 'test:una-vez',
          entries: [
            { accountId: await systemAccountId(tx, 'payout_clearing'), amountCents: -700 },
            { accountId: available, amountCents: 700 },
          ],
        });
      });
    const first = await post();
    const second = await post();
    expect(first.created).toBe(true);
    expect(second).toEqual({ id: first.id, created: false });
    expect(
      await bed.db.select().from(ledgerEntries).where(eq(ledgerEntries.transactionId, first.id)),
    ).toHaveLength(2);
    expect(await userBalances(bed.db, userId)).toEqual({ availableCents: 700, pendingCents: 0 });
  });

  it('si no cuadra, no escribe nada', async () => {
    await expect(
      bed.db.transaction(async (tx) =>
        postTransaction(tx, {
          type: 'adjustment',
          idempotencyKey: 'test:no-cuadra',
          entries: [
            { accountId: await systemAccountId(tx, 'fees'), amountCents: -1 },
            { accountId: await systemAccountId(tx, 'external'), amountCents: 2 },
          ],
        }),
      ),
    ).rejects.toThrow(/suman 1/);
    expect(
      await bed.db
        .select()
        .from(ledgerTransactions)
        .where(eq(ledgerTransactions.idempotencyKey, 'test:no-cuadra')),
    ).toEqual([]);
  });

  it('las cuentas de una persona nueva se crean una sola vez', async () => {
    const userId = await bed.createUser();
    const first = await ensureUserAccounts(bed.db, userId);
    expect(await ensureUserAccounts(bed.db, userId)).toEqual(first);
    expect(await userBalances(bed.db, userId)).toEqual({ availableCents: 0, pendingCents: 0 });
  });
});
