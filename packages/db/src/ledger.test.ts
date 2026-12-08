import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ledgerAccounts, ledgerEntries, ledgerTransactions, users } from '../schema';
import { createTestDb, pgErrorCode } from './testing';

type TestDb = Awaited<ReturnType<typeof createTestDb>>;
type Entries = readonly (readonly [accountId: string, amountCents: number])[];

/** Códigos SQLSTATE que esperamos. */
const CHECK_VIOLATION = '23514';
const UNIQUE_VIOLATION = '23505';
const RESTRICT_VIOLATION = '23001';

describe('ledger: controles en la base de datos', () => {
  let t: TestDb;
  let userId: string;
  let available: string;
  let pending: string;
  let external: string;
  let keyCounter = 0;

  /** Registra una transacción con sus entradas, como lo hará el servicio (todo junto). */
  async function post(
    entries: Entries,
    options: { type?: 'earning_accrual' | 'adjustment'; createdBy?: string } = {},
  ) {
    const key = `test:${++keyCounter}`;
    await t.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(ledgerTransactions)
        .values({
          type: options.type ?? 'earning_accrual',
          idempotencyKey: key,
          createdBy: options.createdBy,
        })
        .returning({ id: ledgerTransactions.id });
      if (!row) throw new Error('sin transacción');
      if (entries.length > 0) {
        await tx.insert(ledgerEntries).values(
          entries.map(([accountId, amountCents]) => ({
            transactionId: row.id,
            accountId,
            amountCents,
          })),
        );
      }
    });
    return key;
  }

  async function failure(promise: Promise<unknown>): Promise<string | undefined> {
    return promise.then(
      () => 'no falló',
      (error: unknown) => pgErrorCode(error),
    );
  }

  async function balance(accountId: string): Promise<number> {
    const [row] = await t.db
      .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.accountId, accountId));
    return row?.total ?? Number.NaN;
  }

  async function transactionExists(key: string): Promise<boolean> {
    const rows = await t.db
      .select({ id: ledgerTransactions.id })
      .from(ledgerTransactions)
      .where(eq(ledgerTransactions.idempotencyKey, key));
    return rows.length > 0;
  }

  beforeAll(async () => {
    t = await createTestDb();
    const [user] = await t.db.insert(users).values({ name: 'Prueba' }).returning({ id: users.id });
    if (!user) throw new Error('sin usuario');
    userId = user.id;
    const accounts = await t.db
      .insert(ledgerAccounts)
      .values([
        { ownerType: 'user', ownerId: userId, kind: 'available' },
        { ownerType: 'user', ownerId: userId, kind: 'pending' },
        { ownerType: 'system', kind: 'external' },
      ])
      .returning({ id: ledgerAccounts.id });
    [available, pending, external] = accounts.map((account) => account.id) as [
      string,
      string,
      string,
    ];
  });

  afterAll(async () => {
    await t.close();
  });

  it('acepta una transacción que suma 0', async () => {
    const key = await post([
      [external, -1500],
      [pending, 1500],
    ]);
    expect(await transactionExists(key)).toBe(true);
  });

  it('rechaza una transacción que no suma 0, y no guarda nada', async () => {
    const before = await balance(pending);
    const code = await failure(
      post([
        [external, -1000],
        [pending, 999],
      ]),
    );
    expect(code).toBe(CHECK_VIOLATION);
    expect(await balance(pending)).toBe(before);
  });

  it('rechaza una transacción con una sola entrada', async () => {
    expect(await failure(post([[pending, 100]]))).toBe(CHECK_VIOLATION);
  });

  it('rechaza una transacción sin entradas', async () => {
    expect(await failure(post([]))).toBe(CHECK_VIOLATION);
  });

  it('rechaza entradas en cero', async () => {
    expect(
      await failure(
        post([
          [external, 0],
          [pending, 0],
        ]),
      ),
    ).toBe(CHECK_VIOLATION);
  });

  it('no deja editar ni borrar entradas o transacciones', async () => {
    await post([
      [external, -200],
      [pending, 200],
    ]);
    expect(await failure(t.db.update(ledgerEntries).set({ amountCents: 1 }))).toBe(
      RESTRICT_VIOLATION,
    );
    expect(await failure(t.db.delete(ledgerEntries))).toBe(RESTRICT_VIOLATION);
    expect(await failure(t.db.update(ledgerTransactions).set({ description: 'x' }))).toBe(
      RESTRICT_VIOLATION,
    );
    expect(await failure(t.db.delete(ledgerTransactions))).toBe(RESTRICT_VIOLATION);
    expect(await failure(t.db.execute(sql`TRUNCATE ledger_entries`))).toBe(RESTRICT_VIOLATION);
  });

  it('no registra dos veces la misma idempotency_key', async () => {
    const insertTwice = t.db.transaction(async (tx) => {
      for (let i = 0; i < 2; i++) {
        await tx
          .insert(ledgerTransactions)
          .values({ type: 'earning_accrual', idempotencyKey: 'repetida' });
      }
    });
    expect(await failure(insertTwice)).toBe(UNIQUE_VIOLATION);
  });

  it('un ajuste manual exige quién lo hizo', async () => {
    const entries: Entries = [
      [external, -50],
      [available, 50],
    ];
    expect(await failure(post(entries, { type: 'adjustment' }))).toBe(CHECK_VIOLATION);
  });

  it('el tipo de cuenta tiene que corresponder al dueño', async () => {
    const wrongKind = t.db
      .insert(ledgerAccounts)
      .values({ ownerType: 'user', ownerId: userId, kind: 'fees' });
    const systemWithOwner = t.db
      .insert(ledgerAccounts)
      .values({ ownerType: 'system', ownerId: userId, kind: 'fees' });
    const duplicated = t.db
      .insert(ledgerAccounts)
      .values({ ownerType: 'system', kind: 'external' });
    expect(await failure(wrongKind)).toBe(CHECK_VIOLATION);
    expect(await failure(systemWithOwner)).toBe(CHECK_VIOLATION);
    expect(await failure(duplicated)).toBe(UNIQUE_VIOLATION);
  });

  it('el saldo de cada cuenta es la suma de sus entradas, y todo el ledger suma 0', async () => {
    const startPending = await balance(pending);
    const startAvailable = await balance(available);
    await post([
      [external, -1000],
      [pending, 1000],
    ]);
    await post([
      [pending, -600],
      [available, 600],
    ]);
    expect(await balance(pending)).toBe(startPending + 400);
    expect(await balance(available)).toBe(startAvailable + 600);

    const [total] = await t.db
      .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
      .from(ledgerEntries);
    expect(total?.total).toBe(0);
  });
});
