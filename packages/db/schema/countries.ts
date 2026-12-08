import { sql } from 'drizzle-orm';
import { boolean, char, check, integer, pgTable, text, unique } from 'drizzle-orm/pg-core';
import { id, timestamps } from './_columns';
import { payoutMethodEnum } from './enums';

/** Países. Se activan desde el panel (`enabled`) sin publicar otra versión de la app (§12). */
export const countries = pgTable(
  'countries',
  {
    id: id(),
    /** ISO 3166-1 alfa-2: `VE`, `US`. */
    code: char('code', { length: 2 }).notNull().unique(),
    name: text('name').notNull(),
    /** Prefijo telefónico: `+58`. */
    dialCode: text('dial_code').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    /** Para formatos de fecha y número: `es-VE`. */
    defaultLocale: text('default_locale').notNull(),
    ...timestamps(),
  },
  (t) => [
    check('countries_code_format', sql`${t.code} ~ '^[A-Z]{2}$'`),
    check('countries_dial_code_format', sql`${t.dialCode} ~ '^\\+[0-9]{1,4}$'`),
  ],
).enableRLS();

/**
 * Métodos de cobro por país, con su comisión y mínimo (valores en la base, no en el código).
 * `eta_text_key` es la clave i18n de «llega en 1 o 2 días» / «llega en minutos».
 */
export const countryPayoutMethods = pgTable(
  'country_payout_methods',
  {
    id: id(),
    countryCode: char('country_code', { length: 2 })
      .notNull()
      .references(() => countries.code),
    method: payoutMethodEnum('method').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    feeCents: integer('fee_cents').notNull(),
    minPayoutCents: integer('min_payout_cents').notNull(),
    etaTextKey: text('eta_text_key').notNull(),
    ...timestamps(),
  },
  (t) => [
    unique('country_payout_methods_country_method').on(t.countryCode, t.method),
    check('country_payout_methods_fee_non_negative', sql`${t.feeCents} >= 0`),
    check('country_payout_methods_min_positive', sql`${t.minPayoutCents} > 0`),
  ],
).enableRLS();
