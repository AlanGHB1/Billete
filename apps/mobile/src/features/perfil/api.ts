import { kycSchema } from '@billete/shared';
import { apiRequest } from '../../lib/api';
import { isDemoMode } from '../../lib/config';
import { readDemo, resetDemo, setDemoResponse } from '../../lib/demo';
import { useSession } from '../../lib/session';
import { demoDeleteAccount, demoUpdatedMe } from './demo';
import {
  accountDeletedResponseSchema,
  accountDeletionCheckSchema,
  meSchema,
  notificationSettingsSchema,
  termsStatusSchema,
  type AccountDelete,
  type MeUpdate,
  type NotificationSettings,
} from './types';

/** Rutas de Perfil en la API (`apps/api/src/modules/users` y `notifications`). */
export const PERFIL_PATHS = {
  me: '/v1/me',
  terms: '/v1/me/terms',
  kyc: '/v1/me/kyc',
  notificationSettings: '/v1/me/notification-settings',
  deletion: '/v1/me/deletion',
} as const;

/** Lo último que «devolvió» la demo (la foto o lo que guardó una mutación). */
function demoGet<T>(path: string, schema: { parse: (value: unknown) => T }): T {
  return schema.parse(readDemo(path, { guest: false }));
}

export const getMe = () => apiRequest(PERFIL_PATHS.me, { schema: meSchema });

/** S6a «Guardar cambios» (nombre y apellido), S6h y el tema. */
export function updateMe(input: MeUpdate) {
  return apiRequest(PERFIL_PATHS.me, {
    method: 'PATCH',
    body: input,
    schema: meSchema,
    demo: () => {
      const next = demoUpdatedMe(demoGet(PERFIL_PATHS.me, meSchema), input);
      setDemoResponse(PERFIL_PATHS.me, next);
      return next;
    },
  });
}

/** S6d: la versión que aceptó, cuándo y el enlace a los Términos completos. */
export const getTerms = () => apiRequest(PERFIL_PATHS.terms, { schema: termsStatusSchema });

/** «Para cobrar» de S6a (solo lectura: el documento llega enmascarado y la dirección no vuelve). */
export const getKyc = () => apiRequest(PERFIL_PATHS.kyc, { schema: kycSchema });

export const getNotificationSettings = () =>
  apiRequest(PERFIL_PATHS.notificationSettings, { schema: notificationSettingsSchema });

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

/** S6e antes de confirmar: cuánto dinero le queda y si se puede borrar ahora. */
export const getDeletionCheck = () =>
  apiRequest(PERFIL_PATHS.deletion, { schema: accountDeletionCheckSchema });

/**
 * S6e «Borrar mi cuenta». La app repite el dinero que mostró: si cambió, la API responde
 * `ACCOUNT_BALANCE_CHANGED`. Después la sesión ya no vale y se olvida en el teléfono.
 */
export async function deleteAccount(input: AccountDelete) {
  await apiRequest(PERFIL_PATHS.me, {
    method: 'DELETE',
    body: input,
    schema: accountDeletedResponseSchema,
    demo: () =>
      demoDeleteAccount(demoGet(PERFIL_PATHS.deletion, accountDeletionCheckSchema), input),
  });
  if (isDemoMode()) resetDemo();
  await useSession.getState().clear();
}
