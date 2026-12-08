import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { campaigns } from './campaigns';
import {
  conversationStatusEnum,
  conversationTopicEnum,
  conversationTypeEnum,
  notificationCategoryEnum,
} from './enums';
import { users } from './users';

/** Bandeja de Notificaciones (S8). El texto se arma en la app con `title_key` + `body_params`. */
export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    /** Cuál de los interruptores de S6g la controla. */
    category: notificationCategoryEnum('category').notNull(),
    /** Evento concreto: `submission_accepted`, `payout_failed`… */
    type: text('type').notNull(),
    titleKey: text('title_key').notNull(),
    bodyParams: jsonb('body_params')
      .$type<Record<string, string | number>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    deepLink: text('deep_link'),
    readAt: tstz('read_at'),
    ...timestamps(),
  },
  (t) => [index('notifications_user_created_idx').on(t.userId, t.createdAt)],
).enableRLS();

/** Interruptores de S6g. Los valores por defecto son los del mapa («Novedades» apagado). */
export const notificationPrefs = pgTable('notification_prefs', {
  id: id(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id),
  money: boolean('money').notNull().default(true),
  videos: boolean('videos').notNull().default(true),
  newJobs: boolean('new_jobs').notNull().default(true),
  news: boolean('news').notNull().default(false),
  ...timestamps(),
}).enableRLS();

/**
 * Conversaciones: «Escríbenos» (`support`, con tema) y el chat con el admin de una campaña
 * (`campaign_admin`, uno por persona y campaña).
 */
export const conversations = pgTable(
  'conversations',
  {
    id: id(),
    type: conversationTypeEnum('type').notNull(),
    campaignId: uuid('campaign_id').references(() => campaigns.id),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    topic: conversationTopicEnum('topic'),
    status: conversationStatusEnum('status').notNull().default('open'),
    ...timestamps(),
  },
  (t) => [
    index('conversations_user_idx').on(t.userId),
    index('conversations_type_status_idx').on(t.type, t.status),
    uniqueIndex('conversations_one_chat_per_campaign_user')
      .on(t.campaignId, t.userId)
      .where(sql`${t.type} = 'campaign_admin'`),
    check(
      'conversations_campaign_only_for_campaign_admin',
      sql`(${t.type} = 'campaign_admin') = (${t.campaignId} IS NOT NULL)`,
    ),
    check(
      'conversations_topic_only_for_support',
      sql`(${t.type} = 'support') = (${t.topic} IS NOT NULL)`,
    ),
  ],
).enableRLS();

export const messages = pgTable(
  'messages',
  {
    id: id(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id),
    body: text('body'),
    /** Captura opcional (bucket privado `chat` o `screenshots`). */
    attachmentPath: text('attachment_path'),
    ...timestamps(),
  },
  (t) => [
    index('messages_conversation_created_idx').on(t.conversationId, t.createdAt),
    check(
      'messages_not_empty',
      sql`(${t.body} IS NOT NULL AND length(trim(${t.body})) > 0) OR ${t.attachmentPath} IS NOT NULL`,
    ),
  ],
).enableRLS();
