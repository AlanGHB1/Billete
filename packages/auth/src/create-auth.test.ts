import {
  otpRequests,
  rateLimits,
  sessions,
  users,
  verifications,
  type Database,
} from '@billete/db';
import { seedBase } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { CURRENT_TERMS_VERSION, type OtpChannel } from '@billete/shared';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth, type Auth } from './create-auth';
import { toAppErrorBody } from './errors';

// Números de ejemplo con 555: nunca reales.
const VE_PHONE = '+584125550134';
const US_PHONE = '+12025550134';
const CO_PHONE = '+573015550134';

let t: Awaited<ReturnType<typeof createTestDb>>;
let db: Database;
let auth: Auth;
let sent: { phoneE164: string; code: string; channel: OtpChannel }[];
let ipCounter = 0;
/** Cada test con su propia IP, para que el límite por IP de un test no afecte a otro. */
let ip: string;

beforeAll(async () => {
  t = await createTestDb();
  db = t.db;
  await seedBase(db);
  auth = createAuth({
    db,
    otpSender: {
      send: (message) => {
        sent.push(message);
        return Promise.resolve();
      },
    },
    secret: 'secreto-de-prueba-con-mas-de-32-caracteres',
    baseURL: 'http://localhost:3000',
    isProduction: false,
  });
});

afterAll(async () => {
  await t.close();
});

beforeEach(async () => {
  sent = [];
  ipCounter += 1;
  ip = `10.0.0.${ipCounter}`;
  // DELETE y no TRUNCATE: el libro de cuentas (ledger) no deja vaciar tablas en bloque.
  for (const table of [otpRequests, verifications, rateLimits, users]) await db.delete(table);
});

async function call(
  method: 'GET' | 'POST',
  path: string,
  { body, headers = {} }: { body?: unknown; headers?: Record<string, string> } = {},
) {
  const response = await auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method,
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  const json: unknown = await response.json().catch(() => null);
  return { response, json };
}

/** Código de nuestra API para una respuesta con error. */
function errorCode({ response, json }: Awaited<ReturnType<typeof call>>) {
  expect(response.ok).toBe(false);
  return toAppErrorBody(response.status, json).body.error.code;
}

const sendCode = (phoneNumber: string, channel: OtpChannel | null = 'whatsapp') =>
  call('POST', '/phone-number/send-otp', {
    body: { phoneNumber },
    headers: channel ? { [OTP_CHANNEL_HEADER]: channel } : {},
  });

const profile = {
  firstName: 'María',
  lastName: 'Pérez',
  countryCode: 'VE',
  isAdultConfirmed: true,
  termsVersionAccepted: CURRENT_TERMS_VERSION,
};

const verify = (
  phoneNumber: string,
  code: string,
  extra: Record<string, unknown> = profile,
  headers: Record<string, string> = {},
) => call('POST', '/phone-number/verify', { body: { phoneNumber, code, ...extra }, headers });

const lastCode = () => sent.at(-1)!.code;
const userCount = async () => (await db.select().from(users)).length;

/** Hace como si los códigos pedidos hubieran sido hace `seconds` segundos. */
const ageOtpRequests = (seconds: number) =>
  db.execute(
    sql`UPDATE otp_requests SET created_at = created_at - make_interval(secs => ${seconds})`,
  );

describe('crear cuenta (R2)', () => {
  it('crea la persona con nombre compuesto, sin correo, con términos y sesión de 60 días', async () => {
    await sendCode(VE_PHONE);
    const { response, json } = await verify(VE_PHONE, lastCode());
    expect(response.status).toBe(200);
    const token = response.headers.get('set-auth-token');
    expect(token).toBeTruthy();
    expect(json).toMatchObject({ status: true, user: { name: 'María Pérez' } });

    const [user] = await db.select().from(users);
    expect(user).toMatchObject({
      name: 'María Pérez',
      firstName: 'María',
      lastName: 'Pérez',
      email: null,
      phoneE164: VE_PHONE,
      phoneVerified: true,
      countryCode: 'VE',
      isAdultConfirmed: true,
      termsVersionAccepted: CURRENT_TERMS_VERSION,
    });
    expect(user!.termsAcceptedAt).toBeInstanceOf(Date);

    const session = await call('GET', '/get-session', {
      headers: { authorization: `Bearer ${token}` },
    });
    const expiresAt = new Date(
      (session.json as { session: { expiresAt: string } }).session.expiresAt,
    );
    const days = (expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(59.9);
    expect(days).toBeLessThanOrEqual(60);
  });

  it('sin apellido no crea la cuenta', async () => {
    await sendCode(VE_PHONE);
    const result = await verify(VE_PHONE, lastCode(), { ...profile, lastName: '  ' });
    expect(errorCode(result)).toBe('VALIDATION_ERROR');
    expect(await userCount()).toBe(0);
  });

  it('un país apagado responde COUNTRY_NOT_AVAILABLE', async () => {
    await sendCode(CO_PHONE);
    const result = await verify(CO_PHONE, lastCode(), { ...profile, countryCode: 'CO' });
    expect(errorCode(result)).toBe('COUNTRY_NOT_AVAILABLE');
    expect(await userCount()).toBe(0);
  });

  it.each([
    ['18+ sin marcar', { isAdultConfirmed: false }],
    ['otra versión de los términos', { termsVersionAccepted: '2020-01-v0' }],
    ['sin términos', { termsVersionAccepted: undefined }],
  ])('%s responde TERMS_NOT_ACCEPTED', async (_, change) => {
    await sendCode(VE_PHONE);
    const result = await verify(VE_PHONE, lastCode(), { ...profile, ...change });
    expect(errorCode(result)).toBe('TERMS_NOT_ACCEPTED');
    expect(await userCount()).toBe(0);
  });
});

describe('pedir el código', () => {
  it.each(['whatsapp', 'sms'] as const)('llega a quien lo manda por %s', async (channel) => {
    const { response } = await sendCode(US_PHONE, channel);
    expect(response.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ phoneE164: US_PHONE, channel });
    expect(sent[0]!.code).toMatch(/^\d{6}$/);
  });

  it('sin canal no se manda nada', async () => {
    expect(errorCode(await sendCode(VE_PHONE, null))).toBe('VALIDATION_ERROR');
    expect(sent).toEqual([]);
  });

  it('un número inválido no se acepta', async () => {
    expect(errorCode(await sendCode('+58412'))).toBe('VALIDATION_ERROR');
    expect(sent).toEqual([]);
  });

  it('pedir otro antes de 30 s responde OTP_RESEND_TOO_SOON con cuánto esperar', async () => {
    await sendCode(VE_PHONE);
    const result = await sendCode(VE_PHONE);
    expect(errorCode(result)).toBe('OTP_RESEND_TOO_SOON');
    expect(Number(result.response.headers.get('retry-after'))).toBeGreaterThan(0);

    await ageOtpRequests(31);
    expect((await sendCode(VE_PHONE)).response.status).toBe(200);
  });

  it('el 6.º código al mismo número en una hora responde RATE_LIMITED', async () => {
    for (let i = 0; i < 5; i++) {
      expect((await sendCode(VE_PHONE)).response.status).toBe(200);
      await ageOtpRequests(31);
    }
    expect(errorCode(await sendCode(VE_PHONE))).toBe('RATE_LIMITED');
    expect(sent).toHaveLength(5);
  });

  it('el 21.º código desde la misma IP en una hora responde RATE_LIMITED', async () => {
    for (let i = 0; i < 20; i++) {
      const phone = `+5841255501${String(i).padStart(2, '0')}`;
      expect((await sendCode(phone)).response.status).toBe(200);
    }
    const blocked = await sendCode('+584125550199');
    expect(errorCode(blocked)).toBe('RATE_LIMITED');
    expect(sent).toHaveLength(20);
  });

  it('guarda el pedido con hashes, nunca el número ni la IP en claro', async () => {
    await sendCode(VE_PHONE, 'sms');
    const [row] = await db.select().from(otpRequests);
    expect(row).toMatchObject({ channel: 'sms' });
    expect(row!.phoneHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row!.ipHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain('5550134');
    expect(JSON.stringify(row)).not.toContain(ip);
  });
});

describe('el código', () => {
  it('incorrecto responde OTP_INVALID', async () => {
    await sendCode(VE_PHONE);
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    expect(errorCode(await verify(VE_PHONE, wrong))).toBe('OTP_INVALID');
  });

  it('caducado responde OTP_EXPIRED', async () => {
    await sendCode(VE_PHONE);
    await db.execute(sql`UPDATE verifications SET expires_at = now() - interval '1 second'`);
    expect(errorCode(await verify(VE_PHONE, lastCode()))).toBe('OTP_EXPIRED');
  });

  it('tras 5 intentos fallidos ya no vale ni el bueno', async () => {
    await sendCode(VE_PHONE);
    const good = lastCode();
    const wrong = good === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++)
      expect(errorCode(await verify(VE_PHONE, wrong))).toBe('OTP_INVALID');
    expect(errorCode(await verify(VE_PHONE, good))).toBe('OTP_TOO_MANY_ATTEMPTS');
    expect(await userCount()).toBe(0);
  });

  it('se usa una sola vez', async () => {
    await sendCode(VE_PHONE);
    const code = lastCode();
    expect((await verify(VE_PHONE, code)).response.status).toBe(200);
    expect(errorCode(await verify(VE_PHONE, code))).toBe('OTP_EXPIRED');
    expect(await db.select().from(verifications)).toEqual([]);
  });
});

describe('entrar (R2b)', () => {
  const login = { [AUTH_INTENT_HEADER]: 'login' };

  async function createAccount() {
    await sendCode(VE_PHONE);
    await verify(VE_PHONE, lastCode());
    await ageOtpRequests(31);
  }

  it('con cuenta: abre una sesión nueva sin tocar las demás (varios dispositivos)', async () => {
    await createAccount();
    await sendCode(VE_PHONE);
    const result = await verify(VE_PHONE, lastCode(), {}, login);
    expect(result.response.status).toBe(200);
    expect(result.response.headers.get('set-auth-token')).toBeTruthy();
    expect(await userCount()).toBe(1);
    expect(await db.select().from(sessions)).toHaveLength(2);
  });

  it('sin cuenta: NEEDS_SIGN_UP, y solo después de acertar el código', async () => {
    await sendCode(VE_PHONE);
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    // Con el código equivocado no se sabe si el número tiene cuenta.
    expect(errorCode(await verify(VE_PHONE, wrong, {}, login))).toBe('OTP_INVALID');
    expect(errorCode(await verify(VE_PHONE, lastCode(), {}, login))).toBe('NEEDS_SIGN_UP');
    expect(await userCount()).toBe(0);
  });
});

describe('sesión', () => {
  it('cerrar sesión anula el token en el servidor', async () => {
    await sendCode(VE_PHONE);
    const { response } = await verify(VE_PHONE, lastCode());
    const authorization = `Bearer ${response.headers.get('set-auth-token')}`;

    const before = await call('GET', '/get-session', { headers: { authorization } });
    expect(before.json).toMatchObject({ user: { phoneNumber: VE_PHONE } });

    const out = await call('POST', '/sign-out', { body: {}, headers: { authorization } });
    expect(out.response.status).toBe(200);

    const after = await call('GET', '/get-session', { headers: { authorization } });
    expect(after.json).toBeNull();
    expect(await db.select().from(sessions)).toEqual([]);
  });

  it('un token inventado no abre sesión', async () => {
    const result = await call('GET', '/get-session', {
      headers: { authorization: 'Bearer inventado.firma' },
    });
    expect(result.json).toBeNull();
  });
});

describe('después del alta', () => {
  /** Crea la cuenta de VE_PHONE y devuelve su `Authorization`. */
  async function signUp() {
    await sendCode(VE_PHONE);
    const { response } = await verify(VE_PHONE, lastCode());
    return `Bearer ${response.headers.get('set-auth-token')}`;
  }

  it('nombre, país y términos no se cambian por Better Auth', async () => {
    const authorization = await signUp();
    for (const change of [
      { firstName: '' },
      { countryCode: 'CO' },
      { isAdultConfirmed: false },
      { termsVersionAccepted: 'otra' },
    ]) {
      const result = await call('POST', '/update-user', {
        body: change,
        headers: { authorization },
      });
      expect(errorCode(result)).toBe('FORBIDDEN');
    }
    const [user] = await db.select().from(users);
    expect(user).toMatchObject({ firstName: 'María', countryCode: 'VE', isAdultConfirmed: true });
  });

  it('el número no se cambia con la sesión abierta (va por el flujo de recuperación)', async () => {
    const authorization = await signUp();
    await ageOtpRequests(60);
    await sendCode(US_PHONE);
    const result = await verify(
      US_PHONE,
      lastCode(),
      { updatePhoneNumber: true },
      { authorization },
    );
    expect(errorCode(result)).toBe('FORBIDDEN');
    const [user] = await db.select().from(users);
    expect(user?.phoneE164).toBe(VE_PHONE);
  });
});

describe('pedidos a la vez', () => {
  it('dos pedidos simultáneos al mismo número: solo sale un código', async () => {
    const results = await Promise.all([sendCode(VE_PHONE), sendCode(VE_PHONE, 'sms')]);
    expect(results.map((r) => r.response.status).sort()).toEqual([200, 429]);
    expect(sent).toHaveLength(1);
    expect(await db.select().from(otpRequests)).toHaveLength(1);
  });
});
