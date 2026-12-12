import { z } from 'zod';
import { apiRequest } from '../../lib/api';

/** Temas de S7a. PENDIENTE de alinear con `@billete/shared` cuando exista la API de soporte. */
export const SUPPORT_TOPICS = ['money', 'video', 'account', 'other'] as const;
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];

export function isSupportTopic(value: unknown): value is SupportTopic {
  return SUPPORT_TOPICS.some((topic) => topic === value);
}

export interface SupportMessageInput {
  topic: SupportTopic;
  message: string;
  /** Número para responder (E.164). Puede no ser el de la cuenta (R2d: cambió de número). */
  replyPhoneE164: string;
}

const supportMessageResponseSchema = z.object({ id: z.string() });

/** Ruta propuesta (anotada en docs/decisiones.md): `POST /v1/support/messages`. */
export const SUPPORT_MESSAGES_PATH = '/v1/support/messages';

/**
 * S7a «Enviar». Crea un mensaje de soporte (`conversations` de tipo `support`), por eso lleva
 * `Idempotency-Key` (CLAUDE.md §4): si se corta la conexión y se reintenta, no se duplica.
 * La captura opcional todavía no se manda (no hay librería para elegir imágenes instalada).
 */
export function sendSupportMessage(input: SupportMessageInput, idempotencyKey: string) {
  return apiRequest(SUPPORT_MESSAGES_PATH, {
    method: 'POST',
    body: input,
    idempotencyKey,
    schema: supportMessageResponseSchema,
    demo: () => ({ id: `demo-${idempotencyKey}` }),
  });
}
