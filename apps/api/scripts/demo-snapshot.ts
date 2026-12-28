import { AUTH_INTENT_HEADER, OTP_CHANNEL_HEADER, createAuth } from '@billete/auth';
import { payoutAccounts, type Database } from '@billete/db';
import { eq } from 'drizzle-orm';
import { DEMO_PHONE, seedBase, seedDemo } from '@billete/db/seeds';
import { createTestDb } from '@billete/db/testing';
import { IDEMPOTENCY_KEY_HEADER, type KycUpsert, type PayoutAccountCreate } from '@billete/shared';
import { pino } from 'pino';
import { createApp } from '../src/app';
import { DEV_AUTH_SECRET } from '../src/env';
import { createDevMoneyDeps } from '../src/money-deps';
import { createFakeBinanceProvider } from '../src/providers/binance';
import type { FakeOutcome } from '../src/providers/payouts';
import { createFakePaypalProvider } from '../src/providers/paypal';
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

/**
 * Lo que María ya dio para cobrar (datos de ejemplo, como los del mapa; el correo es de
 * `example.com`, que nunca recibe correo).
 */
const DEMO_KYC: KycUpsert = {
  legalName: 'María José González',
  documentNumber: 'V-27.418.553',
  city: 'Caracas',
  address: 'Av. Ejemplo 123, Chacao',
};
const DEMO_PAYOUT_ACCOUNT: PayoutAccountCreate = {
  method: 'paypal',
  destination: 'maria.gonzalez@example.com',
};
/** Su retiro de ejemplo: el mínimo ($10), así le sigue quedando saldo para retirar. */
const DEMO_PAYOUT_CENTS = 1000;

/**
 * Las filas que crean las llamadas de María llevan la hora real (la pone la base, y el ledger no
 * deja cambiarlas después). En la foto, cada fecha desde `since` pasa al reloj de la demo,
 * redondeada a la hora y conservando la distancia (el «llega en 2 días» sigue a 2 días). Así la
 * foto sale igual en cada ejecución.
 *
 * Una fecha es «en vivo» si cae entre `since` y `until` (lo que dura el script) o si es
 * posterior y lleva milisegundos: las del seed y las del reloj de la demo van en segundos exactos
 * y nunca se tocan, aunque caigan después de la hora real (el fin de un trabajo dentro de 20 días).
 */
function pinLiveTimestamps(
  snapshot: DemoSnapshot,
  since: Date,
  until: Date,
  now: Date,
): DemoSnapshot {
  const HOUR = 60 * 60 * 1000;
  const text = JSON.stringify(snapshot).replace(
    /"(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)"/g,
    (match, iso: string) => {
      const time = new Date(iso).getTime();
      if (time < since.getTime()) return match;
      if (time > until.getTime() && time % 1000 === 0) return match;
      const hours = Math.round((time - since.getTime()) / HOUR);
      return JSON.stringify(new Date(now.getTime() + hours * HOUR).toISOString());
    },
  );
  return JSON.parse(text) as DemoSnapshot;
}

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

/** Milisegundos en que se creó un UUID v7 (sus primeros 48 bits); `null` si no es v7. */
function uuidV7Time(id: string): number | null {
  if (id[14] !== '7') return null;
  return parseInt(id.replace(/-/g, '').slice(0, 12), 16);
}

/**
 * Cambia cada UUID por uno fijo, en el orden en que aparece (claves y cuerpos, a la vez).
 * Con `newSince`, los creados desde esa hora (los del cobro de María) se numeran **después** de
 * todos los demás: así sumar datos a la foto no mueve los IDs fijos que usan la flecha de
 * desarrollador y los tests (`…001` es Warzone, `…01f` el video no aceptado…).
 */
export function stabilizeIds(snapshot: DemoSnapshot, newSince?: Date): DemoSnapshot {
  const raw = JSON.stringify(snapshot);
  const seen: string[] = [];
  for (const found of raw.match(UUID_PATTERN) ?? []) {
    const id = found.toLowerCase();
    if (!seen.includes(id)) seen.push(id);
  }
  const isNew = (id: string) => {
    const time = uuidV7Time(id);
    return newSince !== undefined && time !== null && time >= newSince.getTime();
  };
  const ordered = [...seen.filter((id) => !isNew(id)), ...seen.filter(isNew)];
  const ids = new Map(ordered.map((id, index) => [id, stableUuid(index + 1)]));
  const text = raw.replace(UUID_PATTERN, (found) => ids.get(found.toLowerCase()) ?? found);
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
  payoutOutcome = 'completed',
}: {
  endpoints?: EndpointSource;
  now?: Date;
  stableIds?: boolean;
  /** Qué responde el proveedor falso al retiro de María (por defecto, llegó al instante). */
  payoutOutcome?: FakeOutcome;
} = {}): Promise<DemoSnapshot> {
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
      // Proveedores falsos: por defecto pagan al instante y el retiro de ejemplo de María «llegó».
      money: createDevMoneyDeps({
        now: () => now,
        payoutProviders: {
          paypal: createFakePaypalProvider({ outcome: () => payoutOutcome }),
          binance: createFakeBinanceProvider({ outcome: () => payoutOutcome }),
        },
      }),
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

    // María ya cobró una vez (Diego, 27/12: «Cómo cobro» como en el mapa). Se hace por la API,
    // como en la app, para que el cifrado, el ledger y el estado del retiro sean los de verdad.
    const asMaria = async (method: 'PUT' | 'POST', path: string, body: unknown) => {
      const res = await app.request(path, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '127.0.0.1',
          authorization: `Bearer ${token}`,
          [IDEMPOTENCY_KEY_HEADER]: `demo-${method}${path.replace(/\//g, '.')}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`${method} ${path} respondió ${res.status}`);
      return (await res.json()) as { id?: string };
    };
    const realStart = new Date();
    await asMaria('PUT', '/v1/me/kyc', DEMO_KYC);
    const account = await asMaria('POST', '/v1/me/payout-accounts', DEMO_PAYOUT_ACCOUNT);
    if (!account.id) throw new Error('POST /v1/me/payout-accounts no devolvió el id');
    // La cuenta la fecha la base con la hora real; el retiro, con el reloj de la demo. Si no se
    // alinean, la cuenta parece creada después de un retiro devuelto y la API da por corregido el
    // correo (sin aviso «Tu retiro no llegó» en el escenario `payout_failed`). Con el reloj de la
    // demo, la foto normal no cambia: `pinLiveTimestamps` la dejaba en esa misma hora.
    await database.db
      .update(payoutAccounts)
      .set({ createdAt: now, updatedAt: now })
      .where(eq(payoutAccounts.id, account.id));
    await asMaria('POST', '/v1/payouts', {
      payoutAccountId: account.id,
      amountCents: DEMO_PAYOUT_CENTS,
    });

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
    const pinned = pinLiveTimestamps(snapshot, realStart, new Date(), now);
    return stableIds ? stabilizeIds(pinned, realStart) : pinned;
  } finally {
    await database.close();
  }
}

/**
 * Escenarios de la foto: el mismo retiro de María, pero con otra respuesta del proveedor falso.
 * La API hace el resto (estado, ledger, aviso en Mi dinero), como con un proveedor de verdad.
 * - `payout_in_flight`: PayPal todavía lo procesa (S5·→ «Retiro en camino»).
 * - `payout_failed`: PayPal no encontró el correo; la API lo devuelve (S5·! «Tu retiro no llegó»).
 */
export const DEMO_SCENARIOS = {
  payout_in_flight: 'processing',
  payout_failed: { failed: 'destination_not_found' },
} as const satisfies Record<string, FakeOutcome>;
export type DemoScenario = keyof typeof DEMO_SCENARIOS;

/** Prefijo de las claves de un escenario: `"SCENARIO payout_failed GET /v1/me/balance"`. */
export const SCENARIO_PREFIX = 'SCENARIO ';

/**
 * Solo lo que cambia en el escenario respecto de la foto normal, con el prefijo del escenario.
 * La app lo pone encima de la foto al abrir su página de desarrollo (S5·→, S5·!).
 */
export function scenarioKeys(
  base: DemoSnapshot,
  scenario: DemoSnapshot,
  name: DemoScenario,
): DemoSnapshot {
  const changed: DemoSnapshot = {};
  for (const [key, body] of Object.entries(scenario)) {
    if (JSON.stringify(base[key]) !== JSON.stringify(body)) {
      changed[`${SCENARIO_PREFIX}${name} ${key}`] = body;
    }
  }
  return changed;
}

/** La foto completa: la normal y, al final, lo que cambia en cada escenario. */
export async function buildDemoSnapshotWithScenarios(): Promise<DemoSnapshot> {
  const names = Object.keys(DEMO_SCENARIOS) as DemoScenario[];
  const [base, ...scenarios] = await Promise.all([
    buildDemoSnapshot(),
    ...names.map((name) => buildDemoSnapshot({ payoutOutcome: DEMO_SCENARIOS[name] })),
  ]);
  if (!base) throw new Error('no se pudo hacer la foto');
  return names.reduce<DemoSnapshot>(
    (all, name, index) => ({ ...all, ...scenarioKeys(base, scenarios[index] ?? {}, name) }),
    base,
  );
}
