import type { NotificationSettings } from '@billete/shared';

/**
 * Formas de las respuestas de Perfil: son las de `@billete/shared`, las mismas que valida la API
 * (`GET/PATCH/DELETE /v1/me`, `/v1/me/terms`, `/v1/me/deletion`, `/v1/me/notification-settings`).
 */
export {
  accountDeletedResponseSchema,
  accountDeletionCheckSchema,
  meSchema,
  notificationSettingsSchema,
  termsStatusSchema,
  type AccountDelete,
  type AccountDeletionCheck,
  type Me,
  type MeUpdate,
  type NotificationSettings,
  type TermsStatus,
} from '@billete/shared';

/** Un interruptor de S6g. */
export type NotificationTopic = keyof NotificationSettings;
