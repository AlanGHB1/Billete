import {
  campaignMembers,
  campaigns,
  conversations,
  messages,
  staffRoles,
  users,
  type Database,
} from '@billete/db';
import type { ConversationTopic, ConversationType } from '@billete/shared';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';

/**
 * Acceso a datos de «Escríbenos» y del chat con el admin (único lugar con sus queries).
 * `Database` acepta también una transacción abierta por el servicio.
 */

const conversationColumns = {
  id: conversations.id,
  type: conversations.type,
  topic: conversations.topic,
  status: conversations.status,
  userId: conversations.userId,
  campaignId: conversations.campaignId,
  campaignTitle: campaigns.title,
  createdAt: conversations.createdAt,
  updatedAt: conversations.updatedAt,
};

export type ConversationRow = Awaited<ReturnType<typeof findConversation>> & {};

/** Fechas al milisegundo para ordenar y comparar con el cursor (JavaScript no guarda más). */
const updatedMs = sql`date_trunc('milliseconds', ${conversations.updatedAt})`;
const messageCreatedMs = sql`date_trunc('milliseconds', ${messages.createdAt})`;

export async function findConversation(db: Database, id: string) {
  const [row] = await db
    .select(conversationColumns)
    .from(conversations)
    .leftJoin(campaigns, eq(campaigns.id, conversations.campaignId))
    .where(eq(conversations.id, id));
  return row;
}

export async function findCampaignChat(db: Database, userId: string, campaignId: string) {
  const [row] = await db
    .select(conversationColumns)
    .from(conversations)
    .leftJoin(campaigns, eq(campaigns.id, conversations.campaignId))
    .where(
      and(
        eq(conversations.type, 'campaign_admin'),
        eq(conversations.userId, userId),
        eq(conversations.campaignId, campaignId),
      ),
    );
  return row;
}

/** Mis conversaciones, de la que se movió más reciente a la más vieja. */
export function listConversations(
  db: Database,
  input: {
    userId: string;
    type?: ConversationType;
    before?: { updatedAt: Date; id: string };
    limit: number;
  },
) {
  return db
    .select(conversationColumns)
    .from(conversations)
    .leftJoin(campaigns, eq(campaigns.id, conversations.campaignId))
    .where(
      and(
        eq(conversations.userId, input.userId),
        input.type ? eq(conversations.type, input.type) : undefined,
        input.before
          ? sql`(${updatedMs}, ${conversations.id}) < (${input.before.updatedAt.toISOString()}::timestamptz, ${input.before.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(sql`${updatedMs} desc`, desc(conversations.id))
    .limit(input.limit);
}

export async function insertConversation(
  db: Database,
  input: {
    type: ConversationType;
    userId: string;
    campaignId?: string;
    topic?: ConversationTopic;
    at: Date;
  },
) {
  const [row] = await db
    .insert(conversations)
    .values({
      type: input.type,
      userId: input.userId,
      campaignId: input.campaignId ?? null,
      topic: input.topic ?? null,
      createdAt: input.at,
      updatedAt: input.at,
    })
    // El chat de un trabajo es uno por persona (índice único): si ya existe, no se duplica.
    .onConflictDoNothing()
    .returning({ id: conversations.id });
  return row;
}

/** Cada mensaje nuevo mueve la conversación arriba y la reabre si estaba cerrada. */
export async function touchConversation(db: Database, id: string, at: Date): Promise<void> {
  await db
    .update(conversations)
    .set({ updatedAt: at, status: 'open' })
    .where(eq(conversations.id, id));
}

const messageColumns = {
  id: messages.id,
  conversationId: messages.conversationId,
  senderId: messages.senderId,
  body: messages.body,
  attachmentPath: messages.attachmentPath,
  createdAt: messages.createdAt,
  senderFirstName: users.firstName,
  senderName: users.name,
};

export type MessageRow = Awaited<ReturnType<typeof findMessage>> & {};

export async function findMessage(db: Database, id: string) {
  const [row] = await db
    .select(messageColumns)
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .where(eq(messages.id, id));
  return row;
}

export async function insertMessage(
  db: Database,
  input: {
    conversationId: string;
    senderId: string;
    body: string;
    attachmentPath?: string;
    at: Date;
  },
): Promise<string> {
  const [row] = await db
    .insert(messages)
    .values({
      conversationId: input.conversationId,
      senderId: input.senderId,
      body: input.body,
      attachmentPath: input.attachmentPath ?? null,
      createdAt: input.at,
      updatedAt: input.at,
    })
    .returning({ id: messages.id });
  if (!row) throw new Error('soporte: no se pudo guardar el mensaje');
  return row.id;
}

/** Mensajes de una conversación, del más nuevo al más viejo. */
export function listMessages(
  db: Database,
  input: { conversationId: string; before?: { createdAt: Date; id: string }; limit: number },
) {
  return db
    .select(messageColumns)
    .from(messages)
    .innerJoin(users, eq(users.id, messages.senderId))
    .where(
      and(
        eq(messages.conversationId, input.conversationId),
        input.before
          ? sql`(${messageCreatedMs}, ${messages.id}) < (${input.before.createdAt.toISOString()}::timestamptz, ${input.before.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(sql`${messageCreatedMs} desc`, desc(messages.id))
    .limit(input.limit);
}

/** El último mensaje de cada conversación (para la lista). */
export function lastMessages(db: Database, conversationIds: string[]) {
  if (conversationIds.length === 0) return Promise.resolve([]);
  return db
    .selectDistinctOn([messages.conversationId], {
      conversationId: messages.conversationId,
      senderId: messages.senderId,
      body: messages.body,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(inArray(messages.conversationId, conversationIds))
    .orderBy(messages.conversationId, desc(messages.createdAt), desc(messages.id));
}

// ── Trabajos, admins y equipo ──────────────────────────────────────────────

export async function findCampaign(db: Database, campaignId: string) {
  const [row] = await db
    .select({ id: campaigns.id, title: campaigns.title, status: campaigns.status })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  return row;
}

/** ¿La persona tomó ese trabajo (y sigue dentro)? */
export async function isActiveMember(
  db: Database,
  userId: string,
  campaignId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: campaignMembers.id })
    .from(campaignMembers)
    .where(
      and(
        eq(campaignMembers.userId, userId),
        eq(campaignMembers.campaignId, campaignId),
        eq(campaignMembers.status, 'active'),
      ),
    );
  return row !== undefined;
}

/** Quien lleva el trabajo (el primero que se asignó, si hay varios). */
export async function findCampaignAdmin(db: Database, campaignId: string) {
  const [row] = await db
    .select({ id: users.id, firstName: users.firstName, name: users.name })
    .from(staffRoles)
    .innerJoin(users, eq(users.id, staffRoles.userId))
    .where(and(eq(staffRoles.role, 'campaign_admin'), eq(staffRoles.campaignId, campaignId)))
    .orderBy(asc(staffRoles.createdAt), asc(staffRoles.id))
    .limit(1);
  return row;
}

export function staffRolesOf(db: Database, userId: string) {
  return db
    .select({ role: staffRoles.role, campaignId: staffRoles.campaignId })
    .from(staffRoles)
    .where(eq(staffRoles.userId, userId));
}

export async function findUserName(db: Database, userId: string) {
  const [row] = await db
    .select({ firstName: users.firstName, name: users.name })
    .from(users)
    .where(eq(users.id, userId));
  return row;
}
