import { kycSchema } from '@billete/shared';
import type { z } from 'zod';
import { ApiError, apiRequest, isApiError } from '../../lib/api';
import { isDemoMode } from '../../lib/config';
import { readDemo, resetDemo, setDemoResponse } from '../../lib/demo';
import { useSession } from '../../lib/session';
import { demoDeletionCheck, demoKyc, demoMe, demoNotificationSettings } from './demo';
import {
  deletionCheckSchema,
  meSchema,
  notificationSettingsSchema,
  type Me,
  type MeUpdate,
  type NotificationSettings,
} from './types';

/**
 * Rutas que usa Perfil. `/v1/me` y `/v1/me/kyc` siguen CLAUDE.md §11; las otras tres son
 * **propuestas** (anotadas en docs/decisiones.md) hasta alinearlas con la API de Perfil.
 */
export const PERFIL_PATHS = {
  me: '/v1/me',
  kyc: '/v1/me/kyc',
  notificationSettings: '/v1/me/notification-settings',
  deletionCheck: '/v1/me/deletion-check',
} as const;

/**
 * GET con respuesta de demo de respaldo: si la foto de demo todavía no tiene la ruta
 * (`NOT_FOUND`), responde lo del seed (`demo.ts`). Sin sesión sigue fallando como siempre.
 */
async function getWithDemoFallback<T>(path: string, schema: z.ZodType<T>, fallback: () => T) {
  try {
    return await apiRequest(path, { schema });
  } catch (error) {
    if (isDemoMode() && isApiError(error, 'NOT_FOUND')) return schema.parse(fallback());
    throw error;
  }
}

/** Lo último que «devolvió» la demo (con los cambios guardados), o el seed. */
function currentDemo<T>(path: string, schema: z.ZodType<T>, fallback: () => T): T {
  const saved = schema.safeParse(readDemo(path, { guest: false }));
  return saved.success ? saved.data : fallback();
}

export const getMe = () => getWithDemoFallback(PERFIL_PATHS.me, meSchema, demoMe);

/** S6a «Guardar cambios»: nombre y apellido. El servidor vuelve a componer `name`. */
export function updateMe(input: MeUpdate) {
  return apiRequest(PERFIL_PATHS.me, {
    method: 'PATCH',
    body: input,
    schema: meSchema,
    demo: () => {
      const before = currentDemo(PERFIL_PATHS.me, meSchema, demoMe);
      const firstName = input.firstName ?? before.firstName ?? '';
      const lastName = input.lastName ?? before.lastName ?? '';
      const next: Me = { ...before, firstName, lastName, name: `${firstName} ${lastName}`.trim() };
      setDemoResponse(PERFIL_PATHS.me, next);
      return next;
    },
  });
}

/** «Para cobrar» de S6a (solo lectura: el documento llega enmascarado y la dirección no vuelve). */
export const getKyc = () => getWithDemoFallback(PERFIL_PATHS.kyc, kycSchema, demoKyc);

export const getNotificationSettings = () =>
  getWithDemoFallback(
    PERFIL_PATHS.notificationSettings,
    notificationSettingsSchema,
    demoNotificationSettings,
  );

/** S6g. `PUT` con los cuatro interruptores: es idempotente y no necesita `Idempotency-Key`. */
export function updateNotificationSettings(settings: NotificationSettings) {
  return apiRequest(PERFIL_PATHS.notificationSettings, {
    method: 'PUT',
    body: settings,
    schema: notificationSettingsSchema,
    demo: () => {
      setDemoResponse(PERFIL_PATHS.notificationSettings, settings);
      return settings;
    },
  });
}

export const getDeletionCheck = () =>
  getWithDemoFallback(PERFIL_PATHS.deletionCheck, deletionCheckSchema, demoDeletionCheck);

/**
 * S6e «Borrar mi cuenta». La API decide si se puede (pregunta #6) y lanza el job
 * `accounts.delete`; después la sesión ya no vale y se olvida en el teléfono.
 */
export async function deleteAccount() {
  await apiRequest(PERFIL_PATHS.me, {
    method: 'DELETE',
    demo: () => {
      const check = currentDemo(PERFIL_PATHS.deletionCheck, deletionCheckSchema, demoDeletionCheck);
      // La demo simula el «no» de la API (con saldo, pregunta #6).
      if (!check.canDelete) throw new ApiError('CONFLICT', 409);
      return null;
    },
  });
  if (isDemoMode()) resetDemo();
  await useSession.getState().clear();
}
