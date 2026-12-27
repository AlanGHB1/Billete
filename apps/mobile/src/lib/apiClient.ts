import type { AppType } from '@billete/api/app-type';
import { hc } from 'hono/client';
import { apiRequest, type RequestOptions } from './api';
import { API_URL } from './config';

/** Base para armar las direcciones. En modo demo no se llama a ninguna: responde la foto. */
const BASE_URL = API_URL || 'http://demo.invalid';

/**
 * El `fetch` del cliente tipado es nuestro `apiRequest`: mismo modo demo, sesión
 * (`Authorization: Bearer` y renovación), espera máxima de 15 s y errores (`ApiError`).
 */
async function viaApiRequest(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = input instanceof Request ? input.url : String(input);
  const path = url.startsWith(BASE_URL) ? url.slice(BASE_URL.length) : url;
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((value, key) => {
    if (key !== 'content-type') headers[key] = value;
  });
  const data = await apiRequest(path, {
    method: (init?.method?.toUpperCase() ?? 'GET') as RequestOptions<unknown>['method'],
    headers,
    body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
  });
  return new Response(JSON.stringify(data ?? null), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/**
 * Cliente tipado de la API (CLAUDE.md §11, idea de Alan): `api.v1.countries.$get()`. Si la ruta
 * no existe en el servidor, falla el `typecheck`, no el teléfono. Solo importa tipos de
 * `@billete/api`: nada del servidor llega a la app.
 *
 * Se usa para leer. Lo que cambia datos sigue con `apiRequest`, que lleva la respuesta del modo
 * demo (`demo`) y la `Idempotency-Key`.
 */
export const api = hc<AppType>(BASE_URL, { fetch: viaApiRequest });
