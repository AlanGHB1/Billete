import { createAuth, type OtpSender } from '@billete/auth';
import { ledgerAccounts, sessions, users } from '@billete/db';
import { DEMO_PHONE, seedBase, seedDemo } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { IDEMPOTENCY_KEY_HEADER, apiErrorResponseSchema } from '@billete/shared';
import { and, eq, isNull } from 'drizzle-orm';
import { randomBytes, randomUUID } from 'node:crypto';
import { pino } from 'pino';
import { createApp } from '../app';
import { createDevMoneyDeps, type MoneyDeps } from '../money-deps';
import { postTransaction } from '../modules/ledger/service';
import type { PublishDeps } from '../publish-deps';
import { createFakePayoutProvider, type FakeOutcome } from '../providers/payouts';

/**
 * Banco de pruebas de los módulos de dinero: PGlite con migraciones + seed base y demo, la API
 * completa con proveedores falsos (sin red) y sesiones creadas directo en la base.
 */
export async function createMoneyTestbed(
  options: { now?: () => Date; publish?: PublishDeps } = {},
) {
  const t = await createTestDb();
  await seedBase(t.db);
  await seedDemo(t.db);

  const silentOtp: OtpSender = { send: () => Promise.resolve() };
  const auth = createAuth({
    db: t.db,
    otpSender: silentOtp,
    secret: 'secreto-de-prueba-con-mas-de-32-caracteres',
    baseURL: 'http://localhost:3000',
    isProduction: false,
  });

  /** Qué responde el proveedor falso al pagar. Se cambia en cada test. */
  const outcome: { next: FakeOutcome } = { next: 'processing' };
  const deps: MoneyDeps = createDevMoneyDeps({
    payoutProviders: {
      paypal: createFakePayoutProvider({ method: 'paypal', outcome: () => outcome.next }),
      binance: createFakePayoutProvider({ method: 'binance', outcome: () => outcome.next }),
    },
    ...(options.now ? { now: options.now } : {}),
  });
  const app = createApp({
    logger: pino({ level: 'silent' }),
    db: t.db,
    auth,
    money: deps,
    publish: options.publish,
  });

  /** Abre una sesión como la de Better Auth y devuelve el token del `Authorization: Bearer`. */
  async function sessionFor(userId: string): Promise<string> {
    const token = randomBytes(24).toString('base64url');
    await t.db.insert(sessions).values({
      userId,
      token,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    return token;
  }

  const [maria] = await t.db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phoneE164, DEMO_PHONE));
  if (!maria) throw new Error('falta María en el seed demo');

  let phoneCounter = 0;
  /** Persona nueva, sin dinero ni datos, en el país que se pida. */
  async function createUser(countryCode: 'VE' | 'US' = 'VE'): Promise<string> {
    phoneCounter += 1;
    const [row] = await t.db
      .insert(users)
      .values({
        name: `Prueba ${phoneCounter}`,
        phoneE164: `+5841255501${String(phoneCounter).padStart(2, '0')}`,
        countryCode,
      })
      .returning({ id: users.id });
    if (!row) throw new Error('no se pudo crear la persona');
    return row.id;
  }

  /** Le pone dinero en «Tu dinero» con un ajuste del equipo (external → available). */
  async function fund(userId: string, cents: number): Promise<void> {
    await t.db.transaction(async (tx) => {
      const [staff] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, 'revision.demo@billete.app'));
      const [external] = await tx
        .select({ id: ledgerAccounts.id })
        .from(ledgerAccounts)
        .where(and(eq(ledgerAccounts.kind, 'external'), isNull(ledgerAccounts.ownerId)));
      await tx
        .insert(ledgerAccounts)
        .values({ ownerType: 'user', ownerId: userId, kind: 'available' })
        .onConflictDoNothing();
      const [available] = await tx
        .select({ id: ledgerAccounts.id })
        .from(ledgerAccounts)
        .where(and(eq(ledgerAccounts.ownerId, userId), eq(ledgerAccounts.kind, 'available')));
      if (!staff || !external || !available) throw new Error('faltan cuentas para el ajuste');
      await postTransaction(tx, {
        type: 'adjustment',
        idempotencyKey: `test:fund:${randomUUID()}`,
        description: 'Saldo de prueba',
        createdBy: staff.id,
        entries: [
          { accountId: external.id, amountCents: -cents },
          { accountId: available.id, amountCents: cents },
        ],
      });
    });
  }

  async function call(
    method: string,
    path: string,
    init: {
      token?: string;
      body?: unknown;
      idempotencyKey?: string;
      headers?: Record<string, string>;
    } = {},
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    if (init.token) headers.set('authorization', `Bearer ${init.token}`);
    if (init.idempotencyKey) headers.set(IDEMPOTENCY_KEY_HEADER, init.idempotencyKey);
    if (init.body !== undefined) headers.set('content-type', 'application/json');
    return app.request(path, {
      method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  }

  return {
    t,
    db: t.db,
    app,
    deps,
    outcome,
    mariaId: maria.id,
    sessionFor,
    createUser,
    fund,
    call,
    close: () => t.close(),
  };
}

export type MoneyTestbed = Awaited<ReturnType<typeof createMoneyTestbed>>;

/** El código de error de una respuesta `{ error: { code, message } }`. */
export async function errorCode(res: Response): Promise<string> {
  return apiErrorResponseSchema.parse(await res.json()).error.code;
}

/** Clave de idempotencia nueva, como la que manda la app en cada intento de la persona. */
export const newKey = () => randomUUID();
