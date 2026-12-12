import { fontScalePrefSchema, themePrefSchema } from '@billete/shared';
import { z } from 'zod';

/**
 * Formas de las respuestas de Perfil.
 *
 * PENDIENTE de alinear con `@billete/shared`: otro agente está construyendo esta noche la API de
 * Perfil (`GET/PATCH /v1/me`, ajustes de notificaciones, borrar cuenta) y su forma exacta todavía
 * no existe en esta rama. Cuando llegue, estos esquemas se reemplazan por los compartidos.
 * Casi todo es opcional para no romper la pantalla si un campo cambia de nombre.
 */

/** `GET /v1/me` y respuesta de `PATCH /v1/me`. JSON en camelCase, como el resto de la API. */
export const meSchema = z.object({
  id: z.string(),
  /** «nombre apellido», compuesto en el servidor. */
  name: z.string(),
  firstName: z.string().nullish(),
  lastName: z.string().nullish(),
  phoneE164: z.string().nullish(),
  countryCode: z.string().nullish(),
  termsVersionAccepted: z.string().nullish(),
  termsAcceptedAt: z.string().nullish(),
  themePref: themePrefSchema.nullish(),
  fontScalePref: fontScalePrefSchema.nullish(),
  /** «Ganaste $124.80 en Billete» (S6). Lo calcula la API; si no viene, no se muestra. */
  totalEarnedCents: z.int().nullish(),
});
export type Me = z.infer<typeof meSchema>;

/** `PATCH /v1/me`: solo lo que cambia. */
export interface MeUpdate {
  firstName?: string;
  lastName?: string;
}

/**
 * S6g. `GET/PUT /v1/me/notification-settings` (ruta propuesta, por alinear). Los campos son las
 * columnas de `notification_prefs`.
 */
export const notificationSettingsSchema = z.object({
  money: z.boolean(),
  videos: z.boolean(),
  newJobs: z.boolean(),
  news: z.boolean(),
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
export type NotificationTopic = keyof NotificationSettings;

/**
 * S6e. `GET /v1/me/deletion-check` (ruta propuesta): cuánto dinero le queda y si la API deja
 * borrar la cuenta ahora. La regla con saldo es la pregunta abierta #6: la decide la API.
 */
export const deletionCheckSchema = z.object({
  availableCents: z.int(),
  pendingCents: z.int(),
  canDelete: z.boolean(),
});
export type DeletionCheck = z.infer<typeof deletionCheckSchema>;
