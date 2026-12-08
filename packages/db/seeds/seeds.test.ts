import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  campaigns,
  countries,
  countryPayoutMethods,
  fraudRules,
  fraudScoreBands,
  ledgerAccounts,
  ledgerEntries,
  submissions,
  users,
} from '../schema';
import { createTestDb } from '../src/testing';
import { DEMO_PHONE, seedBase, seedDemo } from '.';

type TestDb = Awaited<ReturnType<typeof createTestDb>>;

describe('seeds', () => {
  let t: TestDb;
  const now = new Date('2026-12-07T15:00:00Z');

  async function count(table: Parameters<TestDb['db']['$count']>[0]): Promise<number> {
    return t.db.$count(table);
  }

  async function balanceOf(userId: string, kind: 'available' | 'pending'): Promise<number> {
    const [row] = await t.db
      .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
      .from(ledgerEntries)
      .innerJoin(ledgerAccounts, eq(ledgerAccounts.id, ledgerEntries.accountId))
      .where(and(eq(ledgerAccounts.ownerId, userId), eq(ledgerAccounts.kind, kind)));
    return row?.total ?? Number.NaN;
  }

  beforeAll(async () => {
    t = await createTestDb();
  });

  afterAll(async () => {
    await t.close();
  });

  describe('base', () => {
    it('carga países, métodos, reglas de riesgo y cuentas del sistema', async () => {
      await seedBase(t.db);
      expect(await count(countries)).toBe(9);
      expect(await count(countryPayoutMethods)).toBe(4);
      expect(await count(fraudRules)).toBe(7);
      expect(await count(fraudScoreBands)).toBe(3);
      expect(await count(ledgerAccounts)).toBe(3);
    });

    it('lanza solo Venezuela y Estados Unidos', async () => {
      const enabled = await t.db
        .select({ code: countries.code })
        .from(countries)
        .where(eq(countries.enabled, true));
      expect(enabled.map((row) => row.code).sort()).toEqual(['US', 'VE']);
    });

    it('usa el mínimo de $10 y las comisiones del diseño', async () => {
      const methods = await t.db.select().from(countryPayoutMethods);
      expect(methods.every((method) => method.minPayoutCents === 1000)).toBe(true);
      const fees = Object.fromEntries(
        methods.map((m) => [`${m.countryCode}:${m.method}`, m.feeCents]),
      );
      expect(fees).toEqual({ 'VE:paypal': 0, 'VE:binance': 50, 'US:paypal': 0, 'US:binance': 50 });
    });

    it('es idempotente y no pisa lo que se cambió desde el panel', async () => {
      await t.db
        .update(countryPayoutMethods)
        .set({ feeCents: 75 })
        .where(
          and(
            eq(countryPayoutMethods.countryCode, 'VE'),
            eq(countryPayoutMethods.method, 'binance'),
          ),
        );
      await seedBase(t.db);
      expect(await count(countries)).toBe(9);
      expect(await count(ledgerAccounts)).toBe(3);
      const [binance] = await t.db
        .select({ feeCents: countryPayoutMethods.feeCents })
        .from(countryPayoutMethods)
        .where(
          and(
            eq(countryPayoutMethods.countryCode, 'VE'),
            eq(countryPayoutMethods.method, 'binance'),
          ),
        );
      expect(binance?.feeCents).toBe(75);
    });
  });

  describe('demo', () => {
    let mariaId: string;

    beforeAll(async () => {
      expect(await seedDemo(t.db, now)).toEqual({ skipped: false });
      const [maria] = await t.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.phoneE164, DEMO_PHONE));
      if (!maria) throw new Error('sin María');
      mariaId = maria.id;
    });

    it('carga los 5 trabajos del mapa, uno lleno y dos privados', async () => {
      const rows = await t.db
        .select({ status: campaigns.status, visibility: campaigns.visibility })
        .from(campaigns);
      expect(rows).toHaveLength(5);
      expect(rows.filter((row) => row.status === 'full')).toHaveLength(1);
      expect(rows.filter((row) => row.visibility === 'private')).toHaveLength(2);
    });

    it('María tiene $22.50 para retirar y $10.20 en camino (S5)', async () => {
      expect(await balanceOf(mariaId, 'available')).toBe(2250);
      expect(await balanceOf(mariaId, 'pending')).toBe(1020);
    });

    it('sus videos tienen los estados de S4', async () => {
      const rows = await t.db
        .select({ status: submissions.status })
        .from(submissions)
        .where(eq(submissions.userId, mariaId));
      const byStatus = rows.reduce<Record<string, number>>((acc, row) => {
        acc[row.status] = (acc[row.status] ?? 0) + 1;
        return acc;
      }, {});
      expect(byStatus).toEqual({ in_review: 1, counting: 2, paid: 3, rejected: 1 });
    });

    it('todo el ledger suma 0', async () => {
      const [row] = await t.db
        .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
        .from(ledgerEntries);
      expect(row?.total).toBe(0);
    });

    it('no se carga dos veces', async () => {
      expect(await seedDemo(t.db, now)).toEqual({ skipped: true });
      expect(await count(campaigns)).toBe(5);
    });
  });
});
