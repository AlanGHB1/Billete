import { sql } from 'drizzle-orm';
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { id, timestamps, tstz } from './_columns';
import { countries } from './countries';
import {
  devicePlatformEnum,
  fontScalePrefEnum,
  payoutMethodEnum,
  socialAccountStatusEnum,
  socialPlatformEnum,
  themePrefEnum,
  userStatusEnum,
} from './enums';

/**
 * Personas: creadores y equipo (el panel usa la misma tabla con `staff_roles`).
 *
 * Better Auth usa esta tabla como su modelo `user` (Fase 2): `name`, `email`, `email_verified`
 * e `image` son los campos que pide; `phone_e164` y `phone_verified` son los del plugin de
 * teléfono. Sus tablas propias (sesiones, cuentas, códigos y límites) están en `auth.ts`.
 */
export const users = pgTable(
  'users',
  {
    id: id(),
    /** Nombre completo «nombre apellido». Lo pide Better Auth; se compone al crear la cuenta. */
    name: text('name').notNull(),
    /** Nombre y apellido por separado (Alan, fase 2). Obligatorios en las cuentas nuevas. */
    firstName: text('first_name'),
    lastName: text('last_name'),
    /** Solo si entra con Apple o Google, o en el panel. Con teléfono puede no tener correo. */
    email: text('email').unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    /** Formato E.164: `+584125550134`. */
    phoneE164: text('phone_e164').unique(),
    phoneVerified: boolean('phone_verified').notNull().default(false),
    countryCode: char('country_code', { length: 2 }).references(() => countries.code),
    locale: text('locale').notNull().default('es'),
    termsVersionAccepted: text('terms_version_accepted'),
    termsAcceptedAt: tstz('terms_accepted_at'),
    isAdultConfirmed: boolean('is_adult_confirmed').notNull().default(false),
    status: userStatusEnum('status').notNull().default('active'),
    fontScalePref: fontScalePrefEnum('font_scale_pref').notNull().default('system'),
    themePref: themePrefEnum('theme_pref').notNull().default('system'),
    ...timestamps(),
  },
  (t) => [
    check('users_phone_e164_format', sql`${t.phoneE164} ~ '^\\+[1-9][0-9]{6,14}$'`),
    check(
      'users_terms_version_with_date',
      sql`(${t.termsVersionAccepted} IS NULL) = (${t.termsAcceptedAt} IS NULL)`,
    ),
  ],
).enableRLS();

/**
 * Datos para cobrar («Tus datos», S5a). Documento y dirección van **cifrados** (AES-256-GCM,
 * §13): las columnas `*_enc` guardan el texto cifrado, nunca el valor. Nunca van a logs.
 */
export const userKyc = pgTable('user_kyc', {
  id: id(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id),
  legalName: text('legal_name').notNull(),
  /** Depende del país: cédula, DNI, CURP… (§12). */
  documentType: text('document_type').notNull(),
  documentNumberEnc: text('document_number_enc').notNull(),
  city: text('city').notNull(),
  addressEnc: text('address_enc').notNull(),
  countryCode: char('country_code', { length: 2 })
    .notNull()
    .references(() => countries.code),
  verifiedAt: tstz('verified_at'),
  ...timestamps(),
}).enableRLS();

/**
 * Cuentas para cobrar (S5a2, S6b). El destino (correo de PayPal, Pay ID de Binance) va cifrado;
 * `destination_masked` es lo que se muestra («m•••@gmail.com») sin descifrar.
 * Al cambiar de cuenta, la vieja se archiva (los retiros viejos la siguen apuntando).
 */
export const payoutAccounts = pgTable(
  'payout_accounts',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    method: payoutMethodEnum('method').notNull(),
    destinationEnc: text('destination_enc').notNull(),
    destinationMasked: text('destination_masked').notNull(),
    isPrimary: boolean('is_primary').notNull().default(false),
    verifiedAt: tstz('verified_at'),
    archivedAt: tstz('archived_at'),
    ...timestamps(),
  },
  (t) => [
    index('payout_accounts_user_idx').on(t.userId),
    uniqueIndex('payout_accounts_one_primary_per_user')
      .on(t.userId)
      .where(sql`${t.isPrimary} AND ${t.archivedAt} IS NULL`),
  ],
).enableRLS();

/**
 * Cuentas de TikTok / Instagram conectadas por OAuth (§10.1). Los tokens van cifrados.
 * Una misma cuenta de TikTok no puede estar en dos personas de Billete.
 */
export const socialAccounts = pgTable(
  'social_accounts',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    platform: socialPlatformEnum('platform').notNull(),
    handle: text('handle').notNull(),
    externalId: text('external_id').notNull(),
    /** Se borra al desconectar. */
    tokensEnc: text('tokens_enc'),
    /** De `user.info.stats`. Sirve para `min_followers` y la señal «cuenta débil». */
    followerCount: integer('follower_count'),
    statsUpdatedAt: tstz('stats_updated_at'),
    /** Primera vez que vimos la cuenta (señal «cuenta débil»). */
    connectedAt: tstz('connected_at').notNull().defaultNow(),
    status: socialAccountStatusEnum('status').notNull().default('active'),
    ...timestamps(),
  },
  (t) => [
    unique('social_accounts_platform_external_id').on(t.platform, t.externalId),
    index('social_accounts_user_idx').on(t.userId),
    check('social_accounts_follower_count_non_negative', sql`${t.followerCount} >= 0`),
  ],
).enableRLS();

/** Teléfonos con la app, para las notificaciones push (Expo). */
export const devices = pgTable(
  'devices',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    expoPushToken: text('expo_push_token').notNull().unique(),
    platform: devicePlatformEnum('platform').notNull(),
    lastSeenAt: tstz('last_seen_at').notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [index('devices_user_idx').on(t.userId)],
).enableRLS();
