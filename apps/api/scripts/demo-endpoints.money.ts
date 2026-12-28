import { payouts, users, type Database } from '@billete/db';
import { DEMO_PHONE } from '@billete/db/seeds';
import { asc, eq } from 'drizzle-orm';
import type { DemoEndpoint } from './demo-endpoints';

/**
 * Rutas GET de «Mi dinero» y retiros que la app necesita en **modo demo** (sin API). El script
 * de la foto (`demo:snapshot`) las pide con la sesión de María sobre el seed demo y guarda cada
 * respuesta en `apps/mobile/src/lib/demo/snapshot.json`.
 *
 * La foto añade a María sus datos, su PayPal y un retiro de $10 (`demo-snapshot.ts`): le quedan
 * $12.50 disponibles y $10.20 en camino.
 */
export const moneyDemoEndpoints = [
  { path: '/v1/me/balance', auth: true },
  { path: '/v1/me/movements', auth: true },
  { path: '/v1/me/pending-earnings', auth: true },
  { path: '/v1/me/kyc', auth: true },
  { path: '/v1/me/payout-methods', auth: true },
  { path: '/v1/me/payout-accounts', auth: true },
  { path: '/v1/payouts', auth: true },
] as const satisfies readonly DemoEndpoint[];

/**
 * S5·→ / S5·! (`GET /v1/payouts/:id`): el detalle de cada retiro de María, para abrirlo desde
 * «Retiraste a PayPal» (Mi dinero, Cómo cobro). Es una función porque el retiro se crea al hacer
 * la foto, con un ID que se lee de la base.
 */
export async function payoutDetailDemoEndpoints(db: Database): Promise<DemoEndpoint[]> {
  const [maria] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phoneE164, DEMO_PHONE));
  if (!maria) throw new Error('falta María: corre el seed demo antes');
  const rows = await db
    .select({ id: payouts.id })
    .from(payouts)
    .where(eq(payouts.userId, maria.id))
    .orderBy(asc(payouts.id));
  return rows.map((row) => ({ path: `/v1/payouts/${row.id}`, auth: true }));
}
