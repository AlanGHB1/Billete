import { AUTH_ALLOWED_ROUTES, AUTH_BASE_PATH, toAppErrorBody, type Auth } from '@billete/auth';
import { AppError } from '@billete/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/** Cabeceras que se conservan al traducir un error (cuánto esperar antes de reintentar). */
const KEPT_HEADERS = ['retry-after', 'x-retry-after'];

/**
 * `/api/auth/*`: lo atiende Better Auth (enviar y verificar el código, sesión, cerrar sesión).
 * Solo las rutas de `AUTH_ALLOWED_ROUTES`: el resto responde NOT_FOUND.
 * Sus errores se traducen a la forma de la API, `{ error: { code, message } }` (CLAUDE.md §4),
 * para que la app los lea igual que el resto.
 */
export function authRoutes(auth: Auth) {
  return new Hono<AppEnv>().on(['GET', 'POST'], '/*', async (c) => {
    const path = c.req.path.slice(AUTH_BASE_PATH.length);
    if (!AUTH_ALLOWED_ROUTES.has(`${c.req.method} ${path}`)) throw new AppError('NOT_FOUND');

    const response = await auth.handler(c.req.raw);
    if (response.ok || !response.headers.get('content-type')?.includes('json')) return response;

    const { status, body } = toAppErrorBody(
      response.status,
      await response.json().catch(() => null),
    );
    const headers = new Headers({ 'content-type': 'application/json' });
    for (const name of KEPT_HEADERS) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(JSON.stringify(body), { status, headers });
  });
}
