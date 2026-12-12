import type { Kyc } from '@billete/shared';
import type { DeletionCheck, Me, NotificationSettings } from './types';

/**
 * Respuestas de demo mientras la foto (`src/lib/demo/snapshot.json`) no tenga las rutas de Perfil:
 * hoy solo trae `/v1/countries`. Cuando se regenere con la API de Perfil, se usará la foto y esto
 * dejará de leerse (solo responde si la foto no tiene la ruta).
 *
 * Los valores salen del seed demo (`packages/db/seeds/demo.ts`), no se inventan: María González,
 * +58 412 555 0134, Venezuela, términos `2026-12-demo` aceptados hace 30 días, notificaciones
 * con los valores por defecto de `notification_prefs`, $22.50 disponibles y $10.20 en camino,
 * y sin «Tus datos» todavía (está en su primer retiro).
 */
const DAY_MS = 24 * 60 * 60 * 1000;

export function demoMe(now = new Date()): Me {
  return {
    id: 'demo-maria',
    name: 'María González',
    firstName: null,
    lastName: null,
    phoneE164: '+584125550134',
    countryCode: 'VE',
    termsVersionAccepted: '2026-12-demo',
    termsAcceptedAt: new Date(now.getTime() - 30 * DAY_MS).toISOString(),
    themePref: 'system',
    fontScalePref: 'system',
    totalEarnedCents: null,
  };
}

export const demoKyc = (): Kyc => ({ status: 'missing', kyc: null });

export const demoNotificationSettings = (): NotificationSettings => ({
  money: true,
  videos: true,
  newJobs: true,
  news: false,
});

/**
 * Con saldo, la demo **no** deja borrar la cuenta: la regla es la pregunta abierta #6 (legal y de
 * negocio) y lo prudente es no dejar que alguien pierda su dinero sin querer.
 */
export const demoDeletionCheck = (): DeletionCheck => ({
  availableCents: 2250,
  pendingCents: 1020,
  canDelete: false,
});
