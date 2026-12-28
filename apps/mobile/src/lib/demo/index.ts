import snapshot from './snapshot.json';

/**
 * Modo demo: respuestas de la API sin servidor (ver `src/lib/config.ts`).
 *
 * Claves de la foto (las escribe `apps/api/scripts/demo-snapshot.ts`):
 * - `"GET /v1/ruta"`: con la sesión de María (usuaria demo).
 * - `"GUEST GET /v1/ruta"`: sin sesión («Solo mirar»).
 *
 * Lo que cambia datos (tomar un trabajo, retirar…) no llega a ningún servidor: cada mutación
 * del modo demo dice qué responde y puede **sobrescribir** lo que devolverá un GET con
 * `setDemoResponse`, para que la pantalla siguiente se vea como si hubiera pasado de verdad.
 * Las sobrescrituras viven en memoria: al cerrar la app se vuelve a la foto.
 */
const base = snapshot as Record<string, unknown>;
const overrides = new Map<string, unknown>();

export function demoKey(path: string, { guest }: { guest: boolean }): string {
  return `${guest ? 'GUEST ' : ''}GET ${path}`;
}

/** Quita `limit` y `cursor` de la query: la foto guarda la primera página sin ellos. */
function withoutPaging(path: string): string {
  const [pathname, query = ''] = path.split('?');
  const params = query
    .split('&')
    .filter((pair) => pair && !/^(limit|cursor)=/.test(pair))
    .join('&');
  return params ? `${pathname}?${params}` : (pathname ?? path);
}

function lookup(key: string): { found: boolean; body?: unknown } {
  if (overrides.has(key)) return { found: true, body: overrides.get(key) };
  if (Object.hasOwn(base, key)) return { found: true, body: base[key] };
  return { found: false };
}

/**
 * Busca la respuesta de un GET. Con sesión, si una ruta solo está guardada como invitado, se
 * usa esa (las rutas públicas pueden estar solo una vez); al revés no, para no enseñar a un
 * invitado datos de María.
 */
export function readDemo(path: string, { guest }: { guest: boolean }): unknown {
  const candidates = [path, withoutPaging(path)];
  for (const candidate of candidates) {
    const own = lookup(demoKey(candidate, { guest }));
    if (own.found) return own.body;
    if (!guest) {
      const shared = lookup(demoKey(candidate, { guest: true }));
      if (shared.found) return shared.body;
    }
  }
  return undefined;
}

export function setDemoResponse(path: string, body: unknown, { guest = false } = {}): void {
  overrides.set(demoKey(path, { guest }), body);
}

/** Vuelve a la foto original (tests y «Cerrar sesión» en demo). */
export function resetDemo(): void {
  overrides.clear();
}

/** Pausa de cada respuesta demo, para que se vean los estados de carga. */
export const DEMO_DELAY_MS = process.env.NODE_ENV === 'test' ? 0 : 350;

/**
 * Escenarios de la foto (`DEMO_SCENARIOS` en `apps/api/scripts/demo-snapshot.ts`): el mismo
 * retiro de María, en camino (S5·→) o devuelto porque PayPal no encontró el correo (S5·!). Sus
 * claves (`"SCENARIO payout_failed GET /v1/me/balance"`) solo traen lo que cambia.
 */
export const DEMO_SCENARIOS = ['payout_in_flight', 'payout_failed'] as const;
export type DemoScenario = (typeof DEMO_SCENARIOS)[number];
const SCENARIO_PREFIX = 'SCENARIO ';

function scenarioEntries(): { scenario: string; key: string; body: unknown }[] {
  return Object.entries(base)
    .filter(([key]) => key.startsWith(SCENARIO_PREFIX))
    .map(([key, body]) => {
      const rest = key.slice(SCENARIO_PREFIX.length);
      const space = rest.indexOf(' ');
      return { scenario: rest.slice(0, space), key: rest.slice(space + 1), body };
    });
}

/**
 * SOLO DESARROLLO: pone un escenario encima de la foto, o con `null` vuelve a la foto normal en
 * esas rutas. Después hay que recargar las consultas (las pantallas tenían la foto normal).
 */
export function setDemoScenario(name: DemoScenario | null): void {
  const entries = scenarioEntries();
  for (const entry of entries) overrides.delete(entry.key);
  for (const entry of entries) {
    if (entry.scenario === name) overrides.set(entry.key, entry.body);
  }
}
