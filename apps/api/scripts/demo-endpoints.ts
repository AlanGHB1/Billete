import type { Database } from '@billete/db';
import { comunicacionDemoEndpoints } from './demo-endpoints.comunicacion';
import { jobsDemoEndpoints } from './demo-endpoints.jobs';
import { moneyDemoEndpoints, payoutDetailDemoEndpoints } from './demo-endpoints.money';
import { submissionsDemoEndpoints } from './demo-endpoints.submissions';

/**
 * Rutas `GET` cuya respuesta se guarda en la foto de demo de la app
 * (`apps/mobile/src/lib/demo/snapshot.json`). Cada una se pide **con** la sesión de la usuaria
 * demo María (`auth: true`) o **sin** sesión, como invitado de «Solo mirar» (`auth: false`).
 * La clave en la foto la arma `snapshotKey` (`demo-snapshot.ts`).
 *
 * Para que una pantalla nueva funcione en modo demo (Expo Go sin API), añade su ruta tal como la
 * pide la app, con su query si la lleva (`/v1/campaigns?category=clip`), en el archivo de su
 * funcionalidad (`demo-endpoints.<funcionalidad>.ts`), súmala en `demoEndpoints` y vuelve a
 * generar la foto con `pnpm.cmd --filter api demo:snapshot`.
 */
export interface DemoEndpoint {
  path: string;
  /** `true`: con la sesión de María. `false`: sin sesión (invitado). */
  auth: boolean;
}

/** Lo que se pide igual con y sin sesión: la lista de países (R2, R2f, S0a). */
export const COMMON_DEMO_ENDPOINTS: readonly DemoEndpoint[] = [
  { path: '/v1/countries', auth: false },
  { path: '/v1/countries', auth: true },
];

/**
 * Todas las rutas de la foto. Es una función porque algunas llevan IDs que se leen de la base ya
 * sembrada (trabajos, videos).
 */
export async function demoEndpoints(db: Database): Promise<DemoEndpoint[]> {
  return [
    ...COMMON_DEMO_ENDPOINTS,
    ...(await jobsDemoEndpoints(db)),
    ...moneyDemoEndpoints,
    ...(await payoutDetailDemoEndpoints(db)),
    ...(await submissionsDemoEndpoints(db)),
    ...(await comunicacionDemoEndpoints(db)),
  ];
}
