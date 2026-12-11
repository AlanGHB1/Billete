import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth } from '@billete/auth';
import { DEMO_PHONE, seedBase, seedDemo } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { pino } from 'pino';
import { createApp } from '../src/app';
import { DEV_AUTH_SECRET } from '../src/env';
import { DEMO_ENDPOINTS } from './demo-endpoints';

/** Foto de la API: `"GET /v1/ruta"` → cuerpo JSON de la respuesta. */
export type DemoSnapshot = Record<string, unknown>;

/** Clave de una ruta en la foto. La app busca con la misma forma (`apps/mobile/src/lib/api.ts`). */
export const snapshotKey = (path: string) => `GET ${path}`;

/**
 * Levanta la API en memoria (PGlite con migraciones, seed base y seed demo), entra como María
 * por el login real (código por SMS que se lee del `OtpSender` de prueba, nunca `000000`) y
 * pide cada ruta de `endpoints` con su `Authorization: Bearer`. Si alguna no responde 200, falla:
 * la foto nunca guarda errores.
 *
 * No toca ninguna base real ni manda mensajes: todo pasa dentro del proceso.
 */
export async function buildDemoSnapshot({
  endpoints = DEMO_ENDPOINTS,
  now = new Date(),
}: { endpoints?: readonly string[]; now?: Date } = {}): Promise<DemoSnapshot> {
  const database = await createTestDb();
  try {
    await seedBase(database.db);
    await seedDemo(database.db, now);

    const codes: string[] = [];
    const auth = createAuth({
      db: database.db,
      otpSender: {
        send: ({ code }) => {
          codes.push(code);
          return Promise.resolve();
        },
      },
      secret: DEV_AUTH_SECRET,
      baseURL: 'http://localhost:3000',
      isProduction: false,
    });
    const app = createApp({ logger: pino({ level: 'silent' }), db: database.db, auth });

    const post = (path: string, body: unknown, headers: Record<string, string>) =>
      app.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '127.0.0.1', ...headers },
        body: JSON.stringify(body),
      });

    // Entrar como María, igual que la app en R2b.
    const sent = await post(
      '/api/auth/phone-number/send-otp',
      { phoneNumber: DEMO_PHONE },
      { [OTP_CHANNEL_HEADER]: 'sms' },
    );
    const code = codes.at(-1);
    if (!sent.ok || !code) throw new Error(`No se pudo pedir el código de María (${sent.status})`);
    const verified = await post(
      '/api/auth/phone-number/verify',
      { phoneNumber: DEMO_PHONE, code },
      { [AUTH_INTENT_HEADER]: 'login' },
    );
    const token = verified.headers.get('set-auth-token');
    if (!verified.ok || !token) {
      throw new Error(`No se pudo entrar como María (${verified.status})`);
    }

    const snapshot: DemoSnapshot = {};
    for (const path of endpoints) {
      const res = await app.request(path, {
        headers: { authorization: `Bearer ${token}`, 'x-forwarded-for': '127.0.0.1' },
      });
      if (res.status !== 200) {
        throw new Error(`${snapshotKey(path)} respondió ${res.status}: no se guarda en la foto`);
      }
      snapshot[snapshotKey(path)] = await res.json();
    }
    return snapshot;
  } finally {
    await database.close();
  }
}
