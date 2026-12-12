import type { DemoEndpoint } from './demo-endpoints';

/**
 * Rutas GET de «Mi dinero» y retiros que la app necesita en **modo demo** (sin API). El script
 * de la foto (`demo:snapshot`) las pide con la sesión de María sobre el seed demo y guarda cada
 * respuesta en `apps/mobile/src/lib/demo/snapshot.json`.
 *
 * Con el seed demo, María está en su **primer retiro**: $22.50 disponibles, $10.20 en camino,
 * sin «Tus datos» ni cuenta para cobrar (S5 → S5a). Por eso no hay rutas con id de retiro.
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
