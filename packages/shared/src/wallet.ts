import { z } from 'zod';
import { payoutMethodSchema } from './enums';
import { amountCentsSchema, currencySchema } from './money';
import { paginatedSchema } from './pagination';
import { payoutStatusSchema, submissionStatusSchema } from './states';

/**
 * «Mi dinero» (S5). Todo lo calcula la API desde el ledger (CLAUDE.md §0.2, §0.3): la app solo
 * muestra estos números con `formatMoney`. Nombres de campos en snake_case, como CLAUDE.md §11.
 */

/** Fecha y hora en ISO 8601 (UTC). La app la muestra en la zona de la persona. */
const isoDateSchema = z.iso.datetime({ offset: true });

/**
 * Aviso que la API decide mostrar arriba en Mi dinero:
 * - `payout_in_flight`: «Tu retiro va en camino» (S5·→).
 * - `payout_failed`: «Tu retiro no llegó · No perdiste nada» (S5·!), hasta que la persona
 *   corrige su cuenta para cobrar o pide otro retiro.
 */
export const WALLET_NOTICES = ['payout_in_flight', 'payout_failed'] as const;
export const walletNoticeSchema = z.enum(WALLET_NOTICES);
export type WalletNotice = z.infer<typeof walletNoticeSchema>;

/** `GET /v1/me/balance`: la tarjeta Billetera y el botón «Retirar mi dinero». */
export const balanceSchema = z.object({
  currency: currencySchema,
  /** «Tu dinero»: se puede retirar. */
  available_cents: amountCentsSchema,
  /** «en camino»: de videos que todavía cuentan vistas. */
  pending_cents: amountCentsSchema,
  /** «+$X esta semana»: lo que pasó a «Tu dinero» por videos en los últimos 7 días. */
  this_week_cents: amountCentsSchema,
  /** Mínimo para retirar en el país de la persona. `null` si su país no tiene métodos activos. */
  min_payout_cents: amountCentsSchema.nullable(),
  /** «Te faltan $X para retirar». 0 si ya llega al mínimo. */
  missing_cents: amountCentsSchema,
  /** «Con los $X que vienen en camino ya llegas». */
  pending_covers_missing: z.boolean(),
  can_withdraw: z.boolean(),
  notice: walletNoticeSchema.nullable(),
  /** El último retiro (para S5·→ y S5·!). `null` si nunca retiró. */
  latest_payout_id: z.uuid().nullable(),
});
export type Balance = z.infer<typeof balanceSchema>;

/**
 * Tipo de movimiento de «Tu dinero» (la lista «Movimientos» de S5):
 * - `earning`: «Ganaste» (+), un video pasó de «en camino» a «Tu dinero».
 * - `payout`: «Retiro a PayPal» (−).
 * - `payout_fee`: comisión del método (−), ej. Binance.
 * - `payout_reversal`: «Retiro devuelto» (+), el retiro falló y el dinero volvió.
 * - `adjustment`: corrección del equipo (+ o −).
 */
export const MOVEMENT_KINDS = [
  'earning',
  'payout',
  'payout_fee',
  'payout_reversal',
  'adjustment',
] as const;
export const movementKindSchema = z.enum(MOVEMENT_KINDS);
export type MovementKind = z.infer<typeof movementKindSchema>;

export const movementSchema = z.object({
  /** Id de la transacción del ledger. */
  id: z.uuid(),
  kind: movementKindSchema,
  /** Con signo: + entra a «Tu dinero», − sale. */
  amount_cents: amountCentsSchema,
  currency: currencySchema,
  created_at: isoDateSchema,
  /** En `earning`: el trabajo y el video («Video de Warzone»). */
  campaign_title: z.string().nullable(),
  video_title: z.string().nullable(),
  /** En los movimientos de un retiro. */
  payout: z
    .object({
      id: z.uuid(),
      method: payoutMethodSchema,
      status: payoutStatusSchema,
      failure_code: z.string().nullable(),
    })
    .nullable(),
});
export type Movement = z.infer<typeof movementSchema>;

/** `GET /v1/me/movements?cursor=&limit=`. */
export const movementsPageSchema = paginatedSchema(movementSchema);
export type MovementsPage = z.infer<typeof movementsPageSchema>;

/** Un video con dinero «en camino»: por qué está en camino y cuándo pasa a «Tu dinero». */
export const pendingEarningSchema = z.object({
  submission_id: z.uuid(),
  campaign_id: z.uuid(),
  campaign_title: z.string(),
  video_title: z.string().nullable(),
  status: submissionStatusSchema,
  amount_cents: amountCentsSchema,
  /** Cuándo termina de contar vistas. Después se revisa y pasa a «Tu dinero». */
  counting_ends_at: isoDateSchema.nullable(),
  /** Ganancias congeladas por revisión de vistas (CLAUDE.md §10.1). */
  earnings_frozen: z.boolean(),
});
export type PendingEarning = z.infer<typeof pendingEarningSchema>;

/** `GET /v1/me/pending-earnings`. Lista corta (solo videos dentro de su ventana). */
export const pendingEarningsSchema = z.object({
  items: z.array(pendingEarningSchema),
  total_cents: amountCentsSchema,
});
export type PendingEarnings = z.infer<typeof pendingEarningsSchema>;
