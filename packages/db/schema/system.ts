import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { countries } from './countries';
import { fraudActionEnum } from './enums';
import { users } from './users';

/**
 * Header `Idempotency-Key` (§4): se guarda la respuesta para devolver la misma si la app
 * reintenta. `request_hash` detecta la misma clave con otro cuerpo (`IDEMPOTENCY_KEY_MISMATCH`).
 */
export const idempotencyKeys = pgTable(
  'idempotency_keys',
  {
    id: id(),
    userId: uuid('user_id').references(() => users.id),
    /** Método y ruta: `POST /v1/payouts`. */
    scope: text('scope').notNull(),
    key: text('key').notNull(),
    requestHash: text('request_hash').notNull(),
    responseStatus: integer('response_status'),
    responseBody: jsonb('response_body'),
    completedAt: tstz('completed_at'),
    expiresAt: tstz('expires_at').notNull(),
    ...timestamps(),
  },
  (t) => [
    unique('idempotency_keys_user_scope_key').on(t.userId, t.scope, t.key).nullsNotDistinct(),
    index('idempotency_keys_expires_idx').on(t.expiresAt),
  ],
).enableRLS();

/**
 * Transactional outbox (§4): el servicio escribe el evento en la misma transacción que el cambio
 * y el worker lo despacha. Así no se pierden notificaciones ni pagos.
 */
export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: id(),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull(),
    availableAt: tstz('available_at').notNull().defaultNow(),
    processedAt: tstz('processed_at'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    ...timestamps(),
  },
  (t) => [
    index('outbox_events_pending_idx')
      .on(t.availableAt)
      .where(sql`${t.processedAt} IS NULL`),
  ],
).enableRLS();

/** Registro de cada acción del equipo en el panel (§13). Sin datos personales en claro. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: id(),
    actorId: uuid('actor_id').references(() => users.id),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id'),
    before: jsonb('before'),
    after: jsonb('after'),
    requestId: text('request_id'),
    ...timestamps(),
  },
  (t) => [
    index('audit_log_entity_idx').on(t.entityType, t.entityId),
    index('audit_log_actor_created_idx').on(t.actorId, t.createdAt),
  ],
).enableRLS();

/** Versiones de los términos. `country_code` vacío = vale para todos los países. */
export const termsVersions = pgTable(
  'terms_versions',
  {
    id: id(),
    version: text('version').notNull(),
    countryCode: char('country_code', { length: 2 }).references(() => countries.code),
    url: text('url').notNull(),
    publishedAt: tstz('published_at').notNull(),
    ...timestamps(),
  },
  (t) => [unique('terms_versions_version_country').on(t.version, t.countryCode).nullsNotDistinct()],
).enableRLS();

/** Preguntas de Ayuda (S7). `tour_id` abre el recorrido guiado de esa pregunta. */
export const faqItems = pgTable(
  'faq_items',
  {
    id: id(),
    locale: text('locale').notNull().default('es'),
    question: text('question').notNull(),
    answer: text('answer').notNull(),
    tourId: text('tour_id'),
    sortOrder: integer('sort_order').notNull(),
    published: boolean('published').notNull().default(false),
    ...timestamps(),
  },
  (t) => [index('faq_items_locale_order_idx').on(t.locale, t.sortOrder)],
).enableRLS();

/** Señales de vistas falsas con sus puntos y parámetros (§10.1). Editables desde el panel. */
export const fraudRules = pgTable(
  'fraud_rules',
  {
    id: id(),
    key: text('key').notNull().unique(),
    description: text('description').notNull(),
    points: integer('points').notNull(),
    params: jsonb('params')
      .$type<Record<string, number>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    enabled: boolean('enabled').notNull().default(true),
    ...timestamps(),
  },
  (t) => [check('fraud_rules_points_non_negative', sql`${t.points} >= 0`)],
).enableRLS();

/**
 * Qué se hace según el puntaje (§10.1): desde `min_score` hasta el siguiente umbral.
 * Inicial: 0 → `pay`, 40 → `freeze`, 70 → `withhold_suspicious`.
 */
export const fraudScoreBands = pgTable(
  'fraud_score_bands',
  {
    id: id(),
    action: fraudActionEnum('action').notNull().unique(),
    minScore: integer('min_score').notNull().unique(),
    ...timestamps(),
  },
  (t) => [check('fraud_score_bands_min_non_negative', sql`${t.minScore} >= 0`)],
).enableRLS();
