import { bigint, index, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { otpChannelEnum } from './enums';
import { users } from './users';

/**
 * Tablas del login (Better Auth 1.7, fase 2). Mismas convenciones que el resto: UUID v7,
 * snake_case, `created_at`/`updated_at` y RLS activado sin políticas (solo las lee la API).
 * Los nombres de las columnas son los que pide Better Auth; `packages/auth` los enlaza.
 */

/** Sesiones abiertas: una por dispositivo. Duran 60 días y se renuevan con el uso. */
export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** El token que la app manda como `Authorization: Bearer`. */
    token: text('token').notNull().unique(),
    expiresAt: tstz('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    ...timestamps(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
).enableRLS();

/**
 * Formas de entrar de cada persona. Con teléfono no hace falta fila; Apple y Google (tarea 8)
 * guardan aquí su identificador. Sus tokens irán **cifrados** (CLAUDE.md §13).
 */
export const accounts = pgTable(
  'accounts',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Identificador de la persona en el proveedor. */
    accountId: text('account_id').notNull(),
    /** `apple`, `google`… */
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: tstz('access_token_expires_at'),
    refreshTokenExpiresAt: tstz('refresh_token_expires_at'),
    scope: text('scope'),
    /** Lo pide Better Auth; Billete no usa contraseñas. */
    password: text('password'),
    ...timestamps(),
  },
  (t) => [
    unique('accounts_provider_account').on(t.providerId, t.accountId),
    index('accounts_user_idx').on(t.userId),
  ],
).enableRLS();

/**
 * Códigos de un solo uso pendientes («123456:2» = código e intentos fallidos).
 * Viven como mucho 5 minutos y se borran al usarse.
 */
export const verifications = pgTable(
  'verifications',
  {
    id: id(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: tstz('expires_at').notNull(),
    ...timestamps(),
  },
  (t) => [index('verifications_identifier_idx').on(t.identifier)],
).enableRLS();

/** Contadores del límite por IP de Better Auth (en base de datos: sobreviven a reinicios). */
export const rateLimits = pgTable('rate_limits', {
  id: id(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  /** Milisegundos desde 1970 (así lo guarda Better Auth). */
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
  ...timestamps(),
}).enableRLS();

/**
 * Cada código pedido: sirve para el límite por número (5 por hora), la espera de 30 s entre
 * envíos y vigilar el gasto en mensajes. Guarda **hashes**, nunca el número ni la IP en claro.
 */
export const otpRequests = pgTable(
  'otp_requests',
  {
    id: id(),
    phoneHash: text('phone_hash').notNull(),
    ipHash: text('ip_hash'),
    channel: otpChannelEnum('channel').notNull(),
    ...timestamps(),
  },
  (t) => [index('otp_requests_phone_created_idx').on(t.phoneHash, t.createdAt)],
).enableRLS();
