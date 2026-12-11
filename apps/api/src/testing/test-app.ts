import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth } from '@billete/auth';
import { seedBase, seedDemo } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { CURRENT_TERMS_VERSION, apiErrorResponseSchema } from '@billete/shared';
import { pino } from 'pino';
import { createApp } from '../app';

/**
 * API completa para tests: PGlite con migraciones, seed base y (si se pide) seed demo, y login
 * real con Better Auth (el código se lee del `OtpSender` falso, sin mandar nada).
 */
export async function createTestApp(options: { demo?: boolean; now?: Date } = {}) {
  const t = await createTestDb();
  await seedBase(t.db);
  if (options.demo) await seedDemo(t.db, options.now);

  const codes: string[] = [];
  const auth = createAuth({
    db: t.db,
    otpSender: {
      send: ({ code }) => {
        codes.push(code);
        return Promise.resolve();
      },
    },
    secret: 'secreto-de-prueba-con-mas-de-32-caracteres',
    baseURL: 'http://localhost:3000',
    isProduction: false,
  });
  const app = createApp({ logger: pino({ level: 'silent' }), db: t.db, auth });

  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    app.request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.9.9.9', ...headers },
      body: JSON.stringify(body),
    });

  /**
   * Entra con el teléfono y devuelve el token de la sesión. Sin `signUp`, el número tiene que
   * tener cuenta (como María en el seed demo). Cada número solo puede pedir un código cada 30 s.
   */
  async function login(
    phoneNumber: string,
    signUp?: { firstName: string; lastName: string },
  ): Promise<string> {
    const sent = await post(
      '/api/auth/phone-number/send-otp',
      { phoneNumber },
      { [OTP_CHANNEL_HEADER]: 'sms' },
    );
    if (sent.status !== 200) throw new Error(`send-otp respondió ${sent.status}`);
    const res = await post(
      '/api/auth/phone-number/verify',
      signUp
        ? {
            phoneNumber,
            code: codes.at(-1),
            ...signUp,
            countryCode: 'VE',
            isAdultConfirmed: true,
            termsVersionAccepted: CURRENT_TERMS_VERSION,
          }
        : { phoneNumber, code: codes.at(-1) },
      signUp ? {} : { [AUTH_INTENT_HEADER]: 'login' },
    );
    const token = res.headers.get('set-auth-token');
    if (res.status !== 200 || !token) throw new Error(`verify respondió ${res.status}`);
    return token;
  }

  return { ...t, app, login };
}

/** Código de error de una respuesta `{ error: { code, message } }`. */
export async function errorCode(res: Response): Promise<string> {
  return apiErrorResponseSchema.parse(await res.json()).error.code;
}
