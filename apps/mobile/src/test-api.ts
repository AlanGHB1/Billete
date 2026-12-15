import { jest } from '@jest/globals';
import type { Country } from '@billete/shared';

/**
 * Una API de mentira para los tests de pantallas: responde según la ruta («POST /api/auth/…») y
 * guarda lo que se pidió. Por defecto solo conoce `GET /v1/countries`; cada test añade lo suyo
 * con `mockApi`. Una ruta sin respuesta hace fallar el test (así no pasa sin darse cuenta).
 * Solo para tests.
 */

/** Dirección de la API en los tests (la pone `jest.config.js`). */
export const TEST_API_URL = 'http://api.test';

/** Los dos países de lanzamiento, como los devuelve la API con el seed base. */
export const API_COUNTRIES: readonly Country[] = [
  {
    code: 'US',
    name: 'Estados Unidos',
    dialCode: '+1',
    // En el seed base, Binance está apagado en EE. UU.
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
];

export interface ApiRequest {
  method: string;
  /** Solo la ruta: «/api/auth/phone-number/send-otp». */
  path: string;
  headers: Headers;
  /** El cuerpo ya leído como JSON (o `undefined`). */
  body: unknown;
}

export type ApiHandler = (request: ApiRequest) => Response | Promise<Response>;

const handlers = new Map<string, ApiHandler>();
/** Todo lo que la app pidió en este test, en orden. */
export const apiRequests: ApiRequest[] = [];

export function json(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
) {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { 'content-type': 'application/json', ...init.headers },
  });
}

/** Un error con el formato de la API (CLAUDE.md §4). */
export function apiError(code: string, status: number) {
  return json({ error: { code, message: code } }, { status });
}

/** Añade o cambia respuestas: `{ 'POST /api/auth/phone-number/send-otp': () => json({}) }`. */
export function mockApi(routes: Record<string, ApiHandler>) {
  for (const [route, handler] of Object.entries(routes)) handlers.set(route, handler);
}

/** Sin conexión: cada pedido falla como falla `fetch` sin red. */
export function goOffline() {
  global.fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
}

/** Vuelve a empezar: solo `GET /v1/countries`, sin pedidos guardados. Lo llama `jest.setup.ts`. */
export function resetApiMock() {
  handlers.clear();
  apiRequests.length = 0;
  handlers.set('GET /v1/countries', () => json({ items: API_COUNTRIES }));
  global.fetch = jest.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = (init.method ?? 'GET').toUpperCase();
    const rawBody = typeof init.body === 'string' ? init.body : undefined;
    const request: ApiRequest = {
      method,
      path: url.pathname,
      headers: new Headers(init.headers),
      body: rawBody ? (JSON.parse(rawBody) as unknown) : undefined,
    };
    apiRequests.push(request);
    const handler = handlers.get(`${method} ${url.pathname}`);
    if (!handler) throw new Error(`La API de prueba no sabe responder a ${method} ${url.pathname}`);
    return handler(request);
  });
}

/** Token de la sesión que abre la API de prueba. */
export const TEST_SESSION_TOKEN = 'token-de-prueba';

/** La persona de la sesión de prueba. */
export const TEST_USER = {
  id: 'user-1',
  name: 'María Pérez',
  firstName: 'María',
  countryCode: 'VE',
};

/**
 * El login de la API (Better Auth) respondiendo bien: el código sale, el código vale y la sesión
 * es de `TEST_USER`. Cada test puede cambiar una ruta después con `mockApi`.
 */
export function mockAuthApi() {
  mockApi({
    'POST /api/auth/phone-number/send-otp': () => json({ message: 'code sent' }),
    'POST /api/auth/phone-number/verify': () =>
      json(
        { status: true, token: TEST_SESSION_TOKEN, user: TEST_USER },
        { headers: { 'set-auth-token': TEST_SESSION_TOKEN } },
      ),
    'GET /api/auth/get-session': () => json({ session: { id: 'session-1' }, user: TEST_USER }),
    'POST /api/auth/sign-out': () => json({ success: true }),
  });
}

/** Los pedidos a una ruta: `requestsTo('POST /api/auth/phone-number/verify')`. */
export function requestsTo(route: string): ApiRequest[] {
  return apiRequests.filter((r) => `${r.method} ${r.path}` === route);
}
