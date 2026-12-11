import { campaigns, type Database } from '@billete/db';
import { CAMPAIGN_CATEGORIES } from '@billete/shared';
import { asc } from 'drizzle-orm';
import type { DemoEndpoint } from './demo-endpoints';

/**
 * Rutas GET de Trabajos (Fase 3) que la app necesita en modo demo, para la foto de
 * `pnpm --filter api demo:snapshot`. `auth: true` = con la sesión de María; `false` = sin sesión
 * («Solo mirar»). Los IDs de los trabajos del seed demo son aleatorios: por eso es una función que
 * los lee de la base ya sembrada.
 *
 * La misma ruta sale con y sin sesión y las respuestas son distintas (sin sesión, las privadas
 * van con candado y `viewer` es `null`): en la foto, las de invitado llevan el prefijo `GUEST`.
 */
export async function jobsDemoEndpoints(db: Database): Promise<DemoEndpoint[]> {
  const rows = await db.select({ id: campaigns.id }).from(campaigns).orderBy(asc(campaigns.id));
  const lists = ['/v1/campaigns', ...CAMPAIGN_CATEGORIES.map((c) => `/v1/campaigns?category=${c}`)];
  const details = rows.map((row) => `/v1/campaigns/${row.id}`);
  const shared = [...lists, ...details];
  return [
    ...shared.map((path) => ({ path, auth: false })),
    ...shared.map((path) => ({ path, auth: true })),
    { path: '/v1/me/campaigns', auth: true },
    { path: '/v1/me/next-step', auth: true },
  ];
}
