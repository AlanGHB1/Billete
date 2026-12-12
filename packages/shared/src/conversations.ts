import { z } from 'zod';
import { conversationStatusSchema, conversationTopicSchema, conversationTypeSchema } from './enums';
import { paginatedSchema, paginationQuerySchema } from './pagination';

/**
 * Conversaciones con personas del equipo: «Escríbenos» (S7a → S7b, tipo `support`, con tema) y el
 * chat con el admin de un trabajo (S4g, tipo `campaign_admin`, uno por persona y trabajo).
 * Las respuestas del equipo las escribe el panel (fase 5) y llegan también como notificación.
 */

const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Largo máximo de un mensaje. Límite técnico (el cuerpo de la petición pesa como mucho 1 MB). */
export const MESSAGE_MAX_LENGTH = 2000;

/** «Cuéntanos qué pasó» / «Escribe tu pregunta…»: no puede ir vacío. */
export const messageBodySchema = z
  .string()
  .trim()
  .min(1, { error: 'message_required' })
  .max(MESSAGE_MAX_LENGTH, { error: 'message_too_long' });

/**
 * Captura opcional de S7a («Agregar una captura»). **Todavía no hay subida:** la app la subirá
 * a Supabase Storage (bucket privado `screenshots`) con una URL firmada que emitirá la API, y aquí
 * solo manda la ruta del archivo ya subido: `screenshots/<id de la persona>/<uuid>.<ext>`.
 * La API rechaza rutas de otra persona.
 */
export const ATTACHMENT_PATH_PATTERN =
  /^screenshots\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/;
export const attachmentPathSchema = z
  .string()
  .regex(ATTACHMENT_PATH_PATTERN, { error: 'attachment_path_format' });

// ── Peticiones ─────────────────────────────────────────────────────────────

/** `POST /v1/me/conversations` (S7a «Enviar»): abre una conversación de «Escríbenos». */
export const supportConversationCreateSchema = z.strictObject({
  /** «¿Sobre qué es?»: Mi dinero, Mi video, Mi cuenta, Otra cosa. */
  topic: conversationTopicSchema,
  body: messageBodySchema,
  attachmentPath: attachmentPathSchema.optional(),
});
export type SupportConversationCreate = z.input<typeof supportConversationCreateSchema>;

/**
 * `POST /v1/me/conversations/:id/messages` (seguir una conversación) y
 * `POST /v1/campaigns/:id/chat/messages` (S4g «Escribe tu pregunta…»).
 */
export const messageCreateSchema = z.strictObject({
  body: messageBodySchema,
  attachmentPath: attachmentPathSchema.optional(),
});
export type MessageCreate = z.input<typeof messageCreateSchema>;

/** `GET /v1/me/conversations?type=&cursor=&limit=`. */
export const conversationListQuerySchema = paginationQuerySchema.extend({
  type: conversationTypeSchema.optional(),
});
export type ConversationListQuery = z.infer<typeof conversationListQuerySchema>;

// ── Respuestas ─────────────────────────────────────────────────────────────

export const messageAttachmentSchema = z.object({
  path: z.string(),
  /** URL firmada de corta duración. `null` hasta que exista Storage (no hay subida todavía). */
  url: z.string().nullable(),
});

/** Una burbuja del chat. */
export const messageSchema = z.object({
  id: z.uuid(),
  conversationId: z.uuid(),
  body: z.string().nullable(),
  attachment: messageAttachmentSchema.nullable(),
  /** `true`: burbuja de la persona (derecha). `false`: del equipo o del admin (izquierda). */
  fromMe: z.boolean(),
  /** Nombre de pila de quien responde («Carlos»). `null` en los mensajes de la persona. */
  senderName: z.string().nullable(),
  createdAt: isoDateTimeSchema,
});
export type Message = z.infer<typeof messageSchema>;

/**
 * `GET /v1/me/conversations/:id/messages?cursor=&limit=`: del más **nuevo** al más viejo, para
 * abrir el chat abajo y cargar lo anterior al subir. La app los muestra al revés.
 */
export const messageListResponseSchema = paginatedSchema(messageSchema);
export type MessageListResponse = z.infer<typeof messageListResponseSchema>;

export const conversationSummarySchema = z.object({
  id: z.uuid(),
  type: conversationTypeSchema,
  /** Solo en «Escríbenos». */
  topic: conversationTopicSchema.nullable(),
  status: conversationStatusSchema,
  /** Solo en el chat de un trabajo. */
  campaign: z.object({ id: z.uuid(), title: z.string() }).nullable(),
  lastMessage: z
    .object({
      body: z.string().nullable(),
      fromMe: z.boolean(),
      createdAt: isoDateTimeSchema,
    })
    .nullable(),
  createdAt: isoDateTimeSchema,
  /** Cambia con cada mensaje: la lista va de la más reciente a la más vieja. */
  updatedAt: isoDateTimeSchema,
});
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;

/** `GET /v1/me/conversations`. */
export const conversationListResponseSchema = paginatedSchema(conversationSummarySchema);
export type ConversationListResponse = z.infer<typeof conversationListResponseSchema>;

/** Respuesta de `POST /v1/me/conversations` (S7b) y de los `POST …/messages`. */
export const messageSentResponseSchema = z.object({
  conversation: conversationSummarySchema,
  message: messageSchema,
});
export type MessageSentResponse = z.infer<typeof messageSentResponseSchema>;

/**
 * `GET /v1/campaigns/:id/chat` (cabecera de S4g): con quién hablas y la conversación, si ya
 * existe. Los mensajes se leen con `GET /v1/me/conversations/:conversationId/messages`.
 */
export const campaignChatResponseSchema = z.object({
  campaign: z.object({ id: z.uuid(), title: z.string() }),
  /** «Carlos · Admin de Streamer de Warzone». `null` si el trabajo todavía no tiene admin. */
  admin: z.object({ name: z.string() }).nullable(),
  /** `null` hasta el primer mensaje. */
  conversationId: z.uuid().nullable(),
});
export type CampaignChatResponse = z.infer<typeof campaignChatResponseSchema>;
