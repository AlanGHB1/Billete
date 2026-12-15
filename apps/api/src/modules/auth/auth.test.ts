import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth, type OtpSender } from '@billete/auth';
import { seedBase } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { CURRENT_TERMS_VERSION, apiErrorResponseSchema, countryListSchema } from '@billete/shared';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app';

// Número de ejemplo con 555: nunca real.
const PHONE = '+584125550134';

let t: Awaited<ReturnType<typeof createTestDb>>;
let app: ReturnType<typeof createApp>;
const codes: string[] = [];

beforeAll(async () => {
  t = await createTestDb();
  await seedBase(t.db);
  const otpSender: OtpSender = {
    send: ({ code }) => {
      codes.push(code);
      return Promise.resolve();
    },
  };
  const auth = createAuth({
    db: t.db,
    otpSender,
    secret: 'secreto-de-prueba-con-mas-de-32-caracteres',
    baseURL: 'http://localhost:3000',
    isProduction: false,
  });
  app = createApp({ logger: pino({ level: 'silent' }), db: t.db, auth });
});

afterAll(async () => {
  await t.close();
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.1.1.1', ...headers },
    body: JSON.stringify(body),
  });

const errorCode = async (res: Response) =>
  apiErrorResponseSchema.parse(await res.json()).error.code;

describe('login por la API', () => {
  let token: string;

  it('crea la cuenta con el código y devuelve el token en set-auth-token', async () => {
    const sent = await post(
      '/api/auth/phone-number/send-otp',
      { phoneNumber: PHONE },
      { [OTP_CHANNEL_HEADER]: 'whatsapp' },
    );
    expect(sent.status).toBe(200);

    const res = await post('/api/auth/phone-number/verify', {
      phoneNumber: PHONE,
      code: codes.at(-1),
      firstName: 'María',
      lastName: 'Pérez',
      countryCode: 'VE',
      isAdultConfirmed: true,
      termsVersionAccepted: CURRENT_TERMS_VERSION,
    });
    expect(res.status).toBe(200);
    token = res.headers.get('set-auth-token') ?? '';
    expect(token).not.toBe('');
  });

  it('los errores de Better Auth llegan con la forma y los códigos de la API', async () => {
    const res = await post(
      '/api/auth/phone-number/verify',
      { phoneNumber: PHONE, code: '000000' },
      {
        [AUTH_INTENT_HEADER]: 'login',
      },
    );
    expect(res.status).toBe(400);
    // Ya no hay código pendiente: hay que pedir otro.
    expect(await errorCode(res)).toBe('OTP_EXPIRED');
  });

  it('pedir otro código enseguida responde OTP_RESEND_TOO_SOON con Retry-After', async () => {
    const res = await post(
      '/api/auth/phone-number/send-otp',
      { phoneNumber: PHONE },
      { [OTP_CHANNEL_HEADER]: 'sms' },
    );
    expect(res.status).toBe(429);
    expect(await errorCode(res)).toBe('OTP_RESEND_TOO_SOON');
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('la sesión vale con Authorization: Bearer', async () => {
    const res = await app.request('/api/auth/get-session', {
      headers: { authorization: `Bearer ${token}` },
    });
    expect(await res.json()).toMatchObject({ user: { name: 'María Pérez', phoneNumber: PHONE } });
  });
});

describe('rutas de Better Auth que no usa la app', () => {
  it.each([
    ['POST', '/api/auth/update-user'],
    ['POST', '/api/auth/phone-number/reset-password'],
    ['POST', '/api/auth/sign-in/phone-number'],
    ['GET', '/api/auth/phone-number/send-otp'],
  ])('%s %s responde NOT_FOUND', async (method, path) => {
    const res = await app.request(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: method === 'POST' ? '{}' : undefined,
    });
    expect(res.status).toBe(404);
    expect(await errorCode(res)).toBe('NOT_FOUND');
  });
});

describe('GET /v1/countries', () => {
  it('responde con el contrato de packages/shared', async () => {
    const res = await app.request('/v1/countries');
    expect(countryListSchema.safeParse(await res.json()).success).toBe(true);
  });

  it('lista solo los países activos con su prefijo y cómo se cobra', async () => {
    const res = await app.request('/v1/countries');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      items: [
        {
          code: 'US',
          name: 'Estados Unidos',
          dialCode: '+1',
          payoutMethods: ['paypal'],
          minPayoutCents: 1000,
        },
        {
          code: 'VE',
          name: 'Venezuela',
          dialCode: '+58',
          payoutMethods: ['paypal', 'binance'],
          minPayoutCents: 1000,
        },
      ],
    });
  });
});

describe('GET /health/ready', () => {
  it('responde ok si llega a la base de datos', async () => {
    const res = await app.request('/health/ready');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('responde 503 sin base de datos', async () => {
    const res = await createApp({ logger: pino({ level: 'silent' }) }).request('/health/ready');
    expect(res.status).toBe(503);
    expect(await errorCode(res)).toBe('SERVICE_UNAVAILABLE');
  });
});
