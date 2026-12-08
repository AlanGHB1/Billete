import type { AppType } from '@billete/api/app-type';
import { hc } from 'hono/client';

/**
 * Cliente tipado de la API (`hono/client`, CLAUDE.md §11). Solo se usa en el servidor del panel:
 * `API_URL` no es pública.
 */
const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export const api = hc<AppType>(API_URL);

/** ¿La API responde? Para la tarjeta de estado del inicio. */
export async function isApiUp(): Promise<boolean> {
  try {
    const res = await api.health.$get(undefined, {
      init: { cache: 'no-store', signal: AbortSignal.timeout(2000) },
    });
    if (!res.ok) return false;
    const body = await res.json();
    return body.status === 'ok';
  } catch {
    return false;
  }
}
