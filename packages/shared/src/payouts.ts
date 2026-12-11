import { z } from 'zod';
import { payoutMethodSchema } from './enums';
import { amountCentsSchema, currencySchema, positiveAmountCentsSchema } from './money';
import { paginatedSchema } from './pagination';
import { payoutStatusSchema } from './states';

/**
 * Retiros (fase 7): datos para cobrar (KYC), cuentas para cobrar y retiros.
 * Los datos sensibles **nunca** vuelven en claro: la API responde siempre enmascarado
 * (CLAUDE.md §0.6, §13).
 */

const isoDateSchema = z.iso.datetime({ offset: true });

/** Header obligatorio en los endpoints que mueven dinero o crean cosas (CLAUDE.md §4). */
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
/** Lo que acepta la API como clave: la app manda un UUID nuevo por intento de la persona. */
export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_.:-]{8,128}$/, { error: 'idempotency_key_format' });

// ── Datos para cobrar («Tus datos», S5a · S6a) ─────────────────────────────

/**
 * - `missing`: todavía no los dio (el primer retiro los pide).
 * - `pending`: guardados, falta que el proveedor de verificación responda.
 * - `verified`: listos para retirar.
 */
export const KYC_STATUSES = ['missing', 'pending', 'verified'] as const;
export const kycStatusSchema = z.enum(KYC_STATUSES);
export type KycStatus = z.infer<typeof kycStatusSchema>;

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);

/** `PUT /v1/me/kyc`. El país es el de la cuenta; el tipo de documento lo decide la API. */
export const kycUpsertSchema = z.object({
  /** «Nombre completo (como en tu cédula)». */
  legal_name: trimmed(3, 120),
  /** «V-27.418.553». Letras, números, puntos, guiones y espacios. */
  document_number: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9.\- ]{4,30}$/, { error: 'document_number_format' })
    .refine((value) => /\d{4,}/.test(value.replace(/[^0-9]/g, '')), {
      error: 'document_number_format',
    }),
  city: trimmed(2, 80),
  address: trimmed(5, 200),
});
export type KycUpsert = z.infer<typeof kycUpsertSchema>;

/** `GET /v1/me/kyc` y respuesta de `PUT`. El documento va enmascarado; la dirección no vuelve. */
export const kycSchema = z.object({
  status: kycStatusSchema,
  kyc: z
    .object({
      legal_name: z.string(),
      /** `cedula`, `national_id`… según el país (CLAUDE.md §12). */
      document_type: z.string(),
      /** «•••553». */
      document_number_masked: z.string(),
      city: z.string(),
      country_code: z.string(),
      verified_at: isoDateSchema.nullable(),
      updated_at: isoDateSchema,
    })
    .nullable(),
});
export type Kyc = z.infer<typeof kycSchema>;

// ── Cuentas para cobrar (S5a2 · S6b) ───────────────────────────────────────

/** Binance Pay ID: solo números (S5b: «Pay ID 382 914 557»). Se aceptan espacios al escribir. */
export const BINANCE_PAY_ID_PATTERN = /^\d{6,12}$/;

/** `POST /v1/me/payout-accounts`. El destino es el correo de PayPal o el Pay ID de Binance. */
export const payoutAccountCreateSchema = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('paypal'),
    destination: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  }),
  z.object({
    method: z.literal('binance'),
    destination: z
      .string()
      .transform((value) => value.replace(/\s+/g, ''))
      .pipe(z.string().regex(BINANCE_PAY_ID_PATTERN, { error: 'binance_pay_id_format' })),
  }),
]);
export type PayoutAccountCreate = z.infer<typeof payoutAccountCreateSchema>;

export const payoutAccountSchema = z.object({
  id: z.uuid(),
  method: payoutMethodSchema,
  /** «m•••@gmail.com» o «•••••4557». Nunca el destino completo. */
  destination_masked: z.string(),
  is_primary: z.boolean(),
  verified_at: isoDateSchema.nullable(),
  created_at: isoDateSchema,
});
export type PayoutAccount = z.infer<typeof payoutAccountSchema>;

export const payoutAccountListSchema = z.object({ items: z.array(payoutAccountSchema) });
export type PayoutAccountList = z.infer<typeof payoutAccountListSchema>;

/** Un método activo en el país de la persona («Llega en 1 o 2 días · sin costo»). */
export const payoutMethodOptionSchema = z.object({
  method: payoutMethodSchema,
  fee_cents: amountCentsSchema,
  min_payout_cents: amountCentsSchema,
  /** Clave i18n del tiempo de llegada: `payouts:eta_one_to_two_days`. */
  eta_text_key: z.string(),
});
export type PayoutMethodOption = z.infer<typeof payoutMethodOptionSchema>;

/** `GET /v1/me/payout-methods`: «Estas funcionan en Venezuela». */
export const payoutMethodListSchema = z.object({
  country_code: z.string().nullable(),
  items: z.array(payoutMethodOptionSchema),
});
export type PayoutMethodList = z.infer<typeof payoutMethodListSchema>;

// ── Retiros (S5b, S5c, S5·→, S5·!) ─────────────────────────────────────────

/**
 * Por qué falló un retiro (lo traduce cada proveedor). La app muestra el texto y qué hacer:
 * `destination_not_found` = «PayPal no encontró el correo… Corregir mi correo».
 */
export const PAYOUT_FAILURE_CODES = [
  'destination_not_found',
  'destination_invalid',
  'provider_rejected',
  'unknown',
] as const;
export const payoutFailureCodeSchema = z.enum(PAYOUT_FAILURE_CODES);
export type PayoutFailureCode = z.infer<typeof payoutFailureCodeSchema>;

/** `POST /v1/payouts` (con `Idempotency-Key`). */
export const payoutCreateSchema = z.object({
  payout_account_id: z.uuid(),
  /** Lo que sale de «Tu dinero». La comisión del método se descuenta de aquí. */
  amount_cents: positiveAmountCentsSchema,
});
export type PayoutCreate = z.infer<typeof payoutCreateSchema>;

export const payoutSchema = z.object({
  id: z.uuid(),
  status: payoutStatusSchema,
  method: payoutMethodSchema,
  destination_masked: z.string(),
  currency: currencySchema,
  /** Lo que salió de «Tu dinero». */
  amount_cents: amountCentsSchema,
  fee_cents: amountCentsSchema,
  /** Lo que llega a la cuenta: `amount_cents − fee_cents`. */
  net_cents: amountCentsSchema,
  failure_code: z.string().nullable(),
  /** «Puede tardar 1 o 2 días». `null` si el método ya no está en el país. */
  eta_text_key: z.string().nullable(),
  /** «A más tardar el jueves 17». Después de esa fecha: «¿Pasaron más de 2 días? Escríbenos». */
  expected_by: isoDateSchema,
  created_at: isoDateSchema,
  completed_at: isoDateSchema.nullable(),
  failed_at: isoDateSchema.nullable(),
  reversed_at: isoDateSchema.nullable(),
});
export type Payout = z.infer<typeof payoutSchema>;

/** `GET /v1/payouts`: «Tus retiros» (S6b). */
export const payoutsPageSchema = paginatedSchema(payoutSchema);
export type PayoutsPage = z.infer<typeof payoutsPageSchema>;
