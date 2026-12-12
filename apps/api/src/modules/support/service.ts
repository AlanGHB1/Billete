import type { Database } from '@billete/db';
import {
  AppError,
  deepLinks,
  type CampaignChatResponse,
  type ConversationListResponse,
  type ConversationSummary,
  type ConversationTopic,
  type ConversationType,
  type Message,
  type MessageListResponse,
  type MessageSentResponse,
} from '@billete/shared';
import { z } from 'zod';
import { decodeCursor, paginate } from '../../lib/cursor';
import type { Logger } from '../../lib/logger';
import { writeOutboxEvent } from '../../lib/outbox';
import type { PushSender } from '../../providers/push';
import * as notifications from '../notifications/service';
import * as repo from './repository';

/**
 * «Escríbenos» (S7a → S7b) y el chat con el admin de un trabajo (S4g), fase 8.
 *
 * - La persona abre conversaciones de «Escríbenos» (una por envío, con tema) y escribe en el chat
 *   del trabajo solo si lo tomó (`CAMPAIGN_NOT_JOINED`).
 * - Las respuestas del equipo **no tienen ruta pública** (el panel es la fase 5): entran por
 *   `replyAsStaff`, que comprueba el rol (CLAUDE.md §9) y crea la notificación («También verás
 *   la respuesta en Avisos», S7b).
 * - La captura de S7a es solo una referencia a un archivo de Storage (ver `attachmentPathSchema`):
 *   todavía no hay subida ni URL firmada.
 */

export interface SupportDeps {
  push: PushSender;
  logger: Pick<Logger, 'warn'>;
}

const conversationCursorSchema = z.object({ updatedAt: z.iso.datetime(), id: z.uuid() });
const messageCursorSchema = z.object({ createdAt: z.iso.datetime(), id: z.uuid() });

/** «Carlos»: el nombre de pila de quien responde; si no lo tiene, el nombre completo. */
const displayName = (person: { firstName: string | null; name: string }) =>
  person.firstName ?? person.name;

function toMessage(row: repo.MessageRow, viewerId: string): Message {
  const fromMe = row.senderId === viewerId;
  return {
    id: row.id,
    conversationId: row.conversationId,
    body: row.body,
    attachment: row.attachmentPath ? { path: row.attachmentPath, url: null } : null,
    fromMe,
    senderName: fromMe
      ? null
      : displayName({ firstName: row.senderFirstName, name: row.senderName }),
    createdAt: row.createdAt.toISOString(),
  };
}

function toSummary(
  conversation: repo.ConversationRow,
  last: { senderId: string; body: string | null; createdAt: Date } | undefined,
  viewerId: string,
): ConversationSummary {
  return {
    id: conversation.id,
    type: conversation.type,
    topic: conversation.topic,
    status: conversation.status,
    campaign:
      conversation.campaignId && conversation.campaignTitle
        ? { id: conversation.campaignId, title: conversation.campaignTitle }
        : null,
    lastMessage: last
      ? {
          body: last.body,
          fromMe: last.senderId === viewerId,
          createdAt: last.createdAt.toISOString(),
        }
      : null,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
  };
}

/** Solo se puede adjuntar un archivo propio: `screenshots/<id de la persona>/…`. */
function assertOwnAttachment(userId: string, attachmentPath: string | undefined): void {
  if (attachmentPath && !attachmentPath.startsWith(`screenshots/${userId}/`)) {
    throw new AppError('VALIDATION_ERROR', 'Datos inválidos en: attachmentPath');
  }
}

/** La conversación, si es de la persona. Una ajena responde igual que una que no existe. */
async function ownConversation(
  db: Database,
  userId: string,
  conversationId: string,
): Promise<repo.ConversationRow> {
  const conversation = await repo.findConversation(db, conversationId);
  if (!conversation || conversation.userId !== userId) {
    throw new AppError('NOT_FOUND', 'Conversación no encontrada');
  }
  return conversation;
}

async function assertMember(db: Database, userId: string, campaignId: string): Promise<void> {
  if (!(await repo.isActiveMember(db, userId, campaignId))) {
    throw new AppError('CAMPAIGN_NOT_JOINED');
  }
}

async function sentResponse(
  db: Database,
  conversationId: string,
  messageId: string,
  viewerId: string,
): Promise<MessageSentResponse> {
  const [conversation, message] = await Promise.all([
    repo.findConversation(db, conversationId),
    repo.findMessage(db, messageId),
  ]);
  if (!conversation || !message) throw new Error('soporte: falta lo que se acaba de guardar');
  return {
    conversation: toSummary(conversation, message, viewerId),
    message: toMessage(message, viewerId),
  };
}

// ── Lecturas ───────────────────────────────────────────────────────────────

export async function listConversations(
  db: Database,
  input: { userId: string; type?: ConversationType; cursor?: string; limit: number },
): Promise<ConversationListResponse> {
  const position = input.cursor ? decodeCursor(input.cursor, conversationCursorSchema) : undefined;
  const rows = await repo.listConversations(db, {
    userId: input.userId,
    type: input.type,
    before: position ? { updatedAt: new Date(position.updatedAt), id: position.id } : undefined,
    limit: input.limit + 1,
  });
  const lasts = await repo.lastMessages(
    db,
    rows.slice(0, input.limit).map((row) => row.id),
  );
  const lastByConversation = new Map(lasts.map((last) => [last.conversationId, last]));
  return paginate(
    rows,
    input.limit,
    (row) => toSummary(row, lastByConversation.get(row.id), input.userId),
    (row) => ({ updatedAt: row.updatedAt.toISOString(), id: row.id }),
  );
}

export async function listMessages(
  db: Database,
  input: { userId: string; conversationId: string; cursor?: string; limit: number },
): Promise<MessageListResponse> {
  await ownConversation(db, input.userId, input.conversationId);
  const position = input.cursor ? decodeCursor(input.cursor, messageCursorSchema) : undefined;
  const rows = await repo.listMessages(db, {
    conversationId: input.conversationId,
    before: position ? { createdAt: new Date(position.createdAt), id: position.id } : undefined,
    limit: input.limit + 1,
  });
  return paginate(
    rows,
    input.limit,
    (row) => toMessage(row, input.userId),
    (row) => ({ createdAt: row.createdAt.toISOString(), id: row.id }),
  );
}

/** Cabecera de S4g: el trabajo, su admin y la conversación si ya existe. */
export async function getCampaignChat(
  db: Database,
  input: { userId: string; campaignId: string },
): Promise<CampaignChatResponse> {
  const campaign = await repo.findCampaign(db, input.campaignId);
  if (!campaign || campaign.status === 'draft') {
    throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  }
  await assertMember(db, input.userId, campaign.id);
  const [admin, conversation] = await Promise.all([
    repo.findCampaignAdmin(db, campaign.id),
    repo.findCampaignChat(db, input.userId, campaign.id),
  ]);
  return {
    campaign: { id: campaign.id, title: campaign.title },
    admin: admin ? { name: displayName(admin) } : null,
    conversationId: conversation?.id ?? null,
  };
}

// ── Lo que escribe la persona ──────────────────────────────────────────────

/** S7a «Enviar»: abre una conversación de «Escríbenos» con su primer mensaje. */
export async function createSupportConversation(
  db: Database,
  input: { userId: string; topic: ConversationTopic; body: string; attachmentPath?: string },
  now: Date,
): Promise<MessageSentResponse> {
  assertOwnAttachment(input.userId, input.attachmentPath);
  const ids = await db.transaction(async (tx) => {
    const conversation = await repo.insertConversation(tx, {
      type: 'support',
      userId: input.userId,
      topic: input.topic,
      at: now,
    });
    if (!conversation) throw new Error('soporte: no se pudo abrir la conversación');
    const messageId = await repo.insertMessage(tx, {
      conversationId: conversation.id,
      senderId: input.userId,
      body: input.body,
      attachmentPath: input.attachmentPath,
      at: now,
    });
    // Para la bandeja «Escríbenos» del panel (fase 5). Sin texto: solo ids.
    await writeOutboxEvent(tx, 'support.conversation_created', {
      conversationId: conversation.id,
      messageId,
      topic: input.topic,
    });
    return { conversationId: conversation.id, messageId };
  });
  return sentResponse(db, ids.conversationId, ids.messageId, input.userId);
}

async function appendUserMessage(
  db: Database,
  input: { userId: string; conversationId: string; body: string; attachmentPath?: string },
  now: Date,
): Promise<MessageSentResponse> {
  const messageId = await db.transaction(async (tx) => {
    const id = await repo.insertMessage(tx, {
      conversationId: input.conversationId,
      senderId: input.userId,
      body: input.body,
      attachmentPath: input.attachmentPath,
      at: now,
    });
    await repo.touchConversation(tx, input.conversationId, now);
    await writeOutboxEvent(tx, 'conversation.message_created', {
      conversationId: input.conversationId,
      messageId: id,
    });
    return id;
  });
  return sentResponse(db, input.conversationId, messageId, input.userId);
}

/**
 * Seguir una conversación propia. En «Escríbenos», si el equipo ya la cerró, se escribe otra
 * (`CONVERSATION_CLOSED`); el chat de un trabajo es uno solo y se reabre.
 */
export async function sendMessage(
  db: Database,
  input: { userId: string; conversationId: string; body: string; attachmentPath?: string },
  now: Date,
): Promise<MessageSentResponse> {
  assertOwnAttachment(input.userId, input.attachmentPath);
  const conversation = await ownConversation(db, input.userId, input.conversationId);
  if (conversation.type === 'support' && conversation.status === 'closed') {
    throw new AppError('CONVERSATION_CLOSED');
  }
  if (conversation.type === 'campaign_admin' && conversation.campaignId) {
    await assertMember(db, input.userId, conversation.campaignId);
  }
  return appendUserMessage(db, input, now);
}

/** S4g «Escribe tu pregunta…»: el primer mensaje abre el chat del trabajo. */
export async function sendCampaignChatMessage(
  db: Database,
  input: { userId: string; campaignId: string; body: string; attachmentPath?: string },
  now: Date,
): Promise<MessageSentResponse> {
  assertOwnAttachment(input.userId, input.attachmentPath);
  const campaign = await repo.findCampaign(db, input.campaignId);
  if (!campaign || campaign.status === 'draft') {
    throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  }
  await assertMember(db, input.userId, campaign.id);
  await repo.insertConversation(db, {
    type: 'campaign_admin',
    userId: input.userId,
    campaignId: campaign.id,
    at: now,
  });
  const conversation = await repo.findCampaignChat(db, input.userId, campaign.id);
  if (!conversation) throw new Error('soporte: no se pudo abrir el chat del trabajo');
  return appendUserMessage(
    db,
    {
      userId: input.userId,
      conversationId: conversation.id,
      body: input.body,
      attachmentPath: input.attachmentPath,
    },
    now,
  );
}

// ── Respuestas del equipo (servicio interno, sin ruta pública) ─────────────

/**
 * Responde una persona del equipo. Lo usará el panel (fase 5). Comprueba el rol (CLAUDE.md §9):
 * `support` o `superadmin` en «Escríbenos»; el `campaign_admin` de ese trabajo o `superadmin` en
 * el chat de un trabajo. Guarda el mensaje y la notificación en la misma transacción, y después
 * manda el push si corresponde.
 */
export async function replyAsStaff(
  db: Database,
  deps: SupportDeps,
  input: { staffUserId: string; conversationId: string; body: string },
  now: Date,
): Promise<Message> {
  const conversation = await repo.findConversation(db, input.conversationId);
  if (!conversation) throw new AppError('NOT_FOUND', 'Conversación no encontrada');
  if (conversation.userId === input.staffUserId) {
    throw new AppError('FORBIDDEN', 'No se puede responder a sí mismo');
  }

  const roles = await repo.staffRolesOf(db, input.staffUserId);
  const allowed = roles.some(
    (role) =>
      role.role === 'superadmin' ||
      (conversation.type === 'support' && role.role === 'support') ||
      (conversation.type === 'campaign_admin' &&
        role.role === 'campaign_admin' &&
        role.campaignId === conversation.campaignId),
  );
  if (!allowed) throw new AppError('FORBIDDEN', 'Sin rol para responder esta conversación');

  const staff = await repo.findUserName(db, input.staffUserId);
  if (!staff) throw new AppError('FORBIDDEN');

  const { messageId, notification } = await db.transaction(async (tx) => {
    const id = await repo.insertMessage(tx, {
      conversationId: conversation.id,
      senderId: input.staffUserId,
      body: input.body,
      at: now,
    });
    await repo.touchConversation(tx, conversation.id, now);
    const row =
      conversation.type === 'support'
        ? await notifications.createNotification(
            tx,
            {
              userId: conversation.userId,
              type: 'support_reply',
              params: conversation.topic ? { topic: conversation.topic } : {},
              deepLink: deepLinks.supportConversation(conversation.id),
            },
            now,
          )
        : await notifications.createNotification(
            tx,
            {
              userId: conversation.userId,
              type: 'chat_reply',
              params: {
                campaignTitle: conversation.campaignTitle ?? '',
                senderName: displayName(staff),
              },
              deepLink: conversation.campaignId
                ? deepLinks.campaignChat(conversation.campaignId)
                : null,
            },
            now,
          );
    return { messageId: id, notification: row };
  });

  await notifications.deliverPush(db, deps, notification);
  const message = await repo.findMessage(db, messageId);
  if (!message) throw new Error('soporte: falta el mensaje que se acaba de guardar');
  return toMessage(message, conversation.userId);
}
