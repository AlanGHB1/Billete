import { z } from 'zod';
import { devicePlatformSchema, type NotificationCategory } from './enums';
import { idSchema } from './ids';
import { paginatedSchema } from './pagination';

/**
 * Notificaciones (CLAUDE.md §5: en la app se dice «Notificaciones»; el mapa las llama «Avisos»):
 * la lista de S8, el punto rojo de la campana de S1, los interruptores de S6g y el token push que
 * registra el teléfono después de S4d. Los textos los arma la app con `titleKey` + `params`
 * (namespace `notifications` de `apps/mobile/locales/es`).
 */

const isoDateTimeSchema = z.iso.datetime({ offset: true });

// ── Tipos de notificación ──────────────────────────────────────────────────

/**
 * Cada evento que avisa, con el interruptor de S6g que lo controla (`replies` no tiene).
 * Los `params` que lleva cada uno (en camelCase) están al lado.
 */
export const NOTIFICATION_TYPE_CATEGORY = {
  /** «Tu video fue aceptado» · `{ campaignTitle, videoTitle? }`. Lleva a Mi trabajo. */
  submission_accepted: 'videos',
  /** «Un video no se aceptó» · `{ campaignTitle, reason }`. Lleva al video (S4·✕). */
  submission_rejected: 'videos',
  /** «Te pagamos $12.40» · `{ amountCents, campaignTitle }`. Lleva a Mi dinero. */
  submission_paid: 'money',
  /** «Tu dinero llegó a PayPal» · `{ amountCents, method }`. Lleva a Mi dinero. */
  payout_completed: 'money',
  /** «Tu retiro no llegó · No perdiste nada» · `{ amountCents, method }`. Lleva a Mi dinero. */
  payout_failed: 'money',
  /** «[Marca] te aceptó» · `{ campaignTitle }`. Lleva al trabajo. */
  access_approved: 'replies',
  /** «[Marca] no te eligió esta vez» · `{ campaignTitle }`. Lleva al trabajo. */
  access_rejected: 'replies',
  /** «Se abrieron lugares» (S3·lleno) · `{ campaignTitle }`. Lleva al trabajo. */
  slots_opened: 'new_jobs',
  /** «Hay un trabajo nuevo» · `{ campaignTitle }`. Lleva al trabajo. */
  new_job: 'new_jobs',
  /** «Novedades de Billete» · `{}`. Sin pantalla. */
  news: 'news',
  /** «Te respondimos» (S7b: «También verás la respuesta en Avisos») · `{ topic }`. */
  support_reply: 'replies',
  /** «Carlos te respondió» (S4g) · `{ campaignTitle, senderName }`. Lleva al chat. */
  chat_reply: 'replies',
} as const satisfies Record<string, NotificationCategory>;

export type NotificationType = keyof typeof NOTIFICATION_TYPE_CATEGORY;
export const NOTIFICATION_TYPES = Object.keys(NOTIFICATION_TYPE_CATEGORY) as NotificationType[];
export const notificationTypeSchema = z.enum(
  NOTIFICATION_TYPES as [NotificationType, ...NotificationType[]],
);

/** Clave i18n del título: `notifications:types.<tipo>.title` (el cuerpo es `….body`). */
export function notificationTitleKey(type: NotificationType): string {
  return `notifications:types.${type}.title`;
}

/**
 * Pantallas a las que lleva una notificación (rutas de Expo Router, CLAUDE.md §6). La API guarda
 * el `deepLink` ya armado; la app solo lo abre si es una ruta interna (como `returnTo`).
 */
export const deepLinks = {
  job: (campaignId: string) => `/trabajo/${campaignId}`,
  myJob: (campaignId: string) => `/trabajo/${campaignId}/mi-trabajo`,
  campaignChat: (campaignId: string) => `/trabajo/${campaignId}/chat`,
  video: (submissionId: string) => `/video/${submissionId}`,
  wallet: () => '/mi-dinero',
  /** Propuesta (el mapa no tiene esta pantalla): la conversación de «Escríbenos». */
  supportConversation: (conversationId: string) => `/ayuda/mensajes/${conversationId}`,
} as const;

/** Parámetros del texto: solo textos y números (montos en centavos enteros). */
export const notificationParamsSchema = z.record(z.string(), z.union([z.string(), z.number()]));
export type NotificationParams = z.infer<typeof notificationParamsSchema>;

// ── Respuestas ─────────────────────────────────────────────────────────────

/** Una fila de S8. */
export const notificationSchema = z.object({
  id: z.uuid(),
  /**
   * `string` y no el enum a propósito: una app vieja debe poder leer tipos nuevos (y mostrar un
   * texto genérico), igual que los códigos de error.
   */
  type: z.string(),
  category: z.string(),
  titleKey: z.string(),
  params: notificationParamsSchema,
  /** Pantalla que abre al tocarla. `null`: no abre nada. */
  deepLink: z.string().nullable(),
  /** `true` = va en «Nuevos» con el punto; `false` = va en «Antes». */
  isNew: z.boolean(),
  readAt: isoDateTimeSchema.nullable(),
  createdAt: isoDateTimeSchema,
});
export type Notification = z.infer<typeof notificationSchema>;

/** `GET /v1/me/notifications?cursor=&limit=`: de la más nueva a la más vieja. */
export const notificationListResponseSchema = paginatedSchema(notificationSchema);
export type NotificationListResponse = z.infer<typeof notificationListResponseSchema>;

/** `GET /v1/me/notifications/unread-count`: el punto rojo de la campana (S1). */
export const unreadCountResponseSchema = z.object({ unreadCount: z.int().nonnegative() });
export type UnreadCountResponse = z.infer<typeof unreadCountResponseSchema>;

// ── Peticiones ─────────────────────────────────────────────────────────────

/**
 * `POST /v1/me/notifications/read`: marcar como leídas unas (`ids`, al tocar una) o todas
 * (`all: true`, al salir de S8). Responde `UnreadCountResponse`.
 */
export const notificationsReadSchema = z.union([
  z.strictObject({ ids: z.array(idSchema).min(1).max(100) }),
  z.strictObject({ all: z.literal(true) }),
]);
export type NotificationsRead = z.infer<typeof notificationsReadSchema>;

/** `GET` y `PUT /v1/me/notification-settings`: los cuatro interruptores de S6g. */
export const notificationSettingsSchema = z.strictObject({
  /** «Mi dinero»: cuando te pagamos y cómo van tus retiros. */
  money: z.boolean(),
  /** «Mis videos»: si se aceptó o no se aceptó un video. */
  videos: z.boolean(),
  /** «Trabajos nuevos»: cuando hay trabajos que te pueden gustar. */
  newJobs: z.boolean(),
  /** «Novedades de Billete»: consejos y cambios en la app. */
  news: z.boolean(),
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

/** Token de Expo Push (`ExponentPushToken[…]`). */
export const expoPushTokenSchema = z
  .string()
  .regex(/^Expo(nent)?PushToken\[[A-Za-z0-9_-]{8,200}\]$/, { error: 'push_token_format' });

/** `PUT /v1/me/devices`: el teléfono guarda su token después de dar permiso (S4d). */
export const deviceRegisterSchema = z.strictObject({
  expoPushToken: expoPushTokenSchema,
  platform: devicePlatformSchema,
});
export type DeviceRegister = z.infer<typeof deviceRegisterSchema>;

/** `DELETE /v1/me/devices`: al cerrar sesión (S6f) o quitar el permiso. */
export const deviceRemoveSchema = z.strictObject({ expoPushToken: expoPushTokenSchema });
export type DeviceRemove = z.infer<typeof deviceRemoveSchema>;

export const deviceResponseSchema = z.object({
  id: z.uuid(),
  platform: devicePlatformSchema,
  lastSeenAt: isoDateTimeSchema,
});
export type DeviceResponse = z.infer<typeof deviceResponseSchema>;

export const deviceRemoveResponseSchema = z.object({ removed: z.boolean() });
export type DeviceRemoveResponse = z.infer<typeof deviceRemoveResponseSchema>;

/** Para la API: la categoría de un tipo (decide qué interruptor lo silencia). */
export function notificationCategoryOf(type: NotificationType): NotificationCategory {
  return NOTIFICATION_TYPE_CATEGORY[type];
}
