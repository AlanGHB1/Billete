import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth } from '@billete/auth';
import type { Database } from '@billete/db';
import { DEMO_PHONE, seedBase, seedDemo } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { pino } from 'pino';
import { createApp } from '../src/app';
import { DEV_AUTH_SECRET } from '../src/env';
import { demoEndpoints, type DemoEndpoint } from './demo-endpoints';

/**
 * Foto de demo de la API (`apps/mobile/src/lib/demo/snapshot.json`): la app la usa en **modo
 * demo** (Expo Go sin servidor) en vez de llamar a la API.
 *
 * ## Formato
 *
 * Un objeto JSON. Cada clave es una petición `GET` y su valor es el cuerpo **tal cual** lo
 * devuelve la API (status 200; la foto nunca guarda errores):
 *
 * - Con sesión (María): `"GET /v1/ruta?query"`, p. ej. `"GET /v1/me/balance"`.
 * - Sin sesión (invitado, «Solo mirar»): `"GUEST GET /v1/ruta?query"`, p. ej.
 *   `"GUEST GET /v1/campaigns"`.
 *
 * La ruta va exactamente como la pide la app, con su query en el mismo orden
 * (`/v1/campaigns?category=clip`). Si la app no encuentra la clave, en modo demo es un error.
 *
 * ## Estable entre ejecuciones
 *
 * - El seed y la API corren con un reloj fijo (`DEMO_NOW`), así «Termina en 6 días» o «esta
 *   semana» salen igual cada vez. Las fechas absolutas de la foto son de alrededor de `DEMO_NOW`.
 * - Los IDs del seed son UUID v7 aleatorios: al final, cada UUID se cambia por uno fijo
 *   (`00000000-0000-7000-8000-000000000001`, `…002`…) en el orden en que aparece por primera vez,
 *   **en claves y cuerpos a la vez**, así los enlaces entre rutas siguen funcionando
 *   (`GET /v1/campaigns/<id>` usa el mismo `<id>` que la lista).
 */
export type DemoSnapshot = Record<string, unknown>;

/** Reloj fijo de la foto de demo. */
export const DEMO_NOW = new Date('2026-12-12T15:00:00.000Z');

/** Prefijo de las peticiones sin sesión. */
export const GUEST_PREFIX = 'GUEST ';

/** Clave de una ruta en la foto. La app busca con la misma forma. */
export function snapshotKey(path: string, options: { guest?: boolean } = {}): string {
  return `${options.guest ? GUEST_PREFIX : ''}GET ${path}`;
}

const UUID_PATTERN = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** UUID fijo número `n` (empieza en 1). Válido para `z.uuid()` (versión 7, variante RFC). */
export function stableUuid(n: number): string {
  return `00000000-0000-7000-8000-${n.toString(16).padStart(12, '0')}`;
}

/** Cambia cada UUID por uno fijo, en el orden en que aparece (claves y cuerpos, a la vez). */
export function stabilizeIds(snapshot: DemoSnapshot): DemoSnapshot {
  const ids = new Map<string, string>();
  const text = JSON.stringify(snapshot).replace(UUID_PATTERN, (found) => {
    const id = found.toLowerCase();
    let stable = ids.get(id);
    if (!stable) {
      stable = stableUuid(ids.size + 1);
      ids.set(id, stable);
    }
    return stable;
  });
  return JSON.parse(text) as DemoSnapshot;
}

type EndpointSource =
  | readonly DemoEndpoint[]
  | ((db: Database) => Promise<readonly DemoEndpoint[]> | readonly DemoEndpoint[]);

/**
 * Levanta la API en memoria (PGlite con migraciones, seed base y seed demo), entra como María
 * por el login real (código por SMS que se lee del `OtpSender` de prueba, nunca `000000`) y
 * pide cada ruta de `endpoints`, con su `Authorization: Bearer` o sin él. Si alguna no responde
 * 200, o dos rutas dan la misma clave, falla: la foto nunca guarda errores.
 *
 * No toca ninguna base real ni manda mensajes: todo pasa dentro del proceso.
 */
export async function buildDemoSnapshot({
  endpoints = demoEndpoints,
  now = DEMO_NOW,
  stableIds = true,
}: { endpoints?: EndpointSource; now?: Date; stableIds?: boolean } = {}): Promise<DemoSnapshot> {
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
    const app = createApp({
      logger: pino({ level: 'silent' }),
      db: database.db,
      auth,
      now: () => now,
    });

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

    const list = typeof endpoints === 'function' ? await endpoints(database.db) : endpoints;
    const snapshot: DemoSnapshot = {};
    for (const { path, auth: withSession } of list) {
      const key = snapshotKey(path, { guest: !withSession });
      if (key in snapshot) throw new Error(`${key} está dos veces en la lista de la foto`);
      const res = await app.request(path, {
        headers: {
          'x-forwarded-for': '127.0.0.1',
          ...(withSession ? { authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.status !== 200) {
        throw new Error(`${key} respondió ${res.status}: no se guarda en la foto`);
      }
      snapshot[key] = await res.json();
    }
    return stableIds ? stabilizeIds(snapshot) : snapshot;
  } finally {
    await database.close();
  }
}
