import { z } from 'zod';
import { personNameSchema } from './auth';
import { fontScalePrefSchema, themePrefSchema } from './enums';
import { amountCentsSchema, currencySchema } from './money';

/**
 * Perfil y ajustes de la persona: S6 Perfil, S6a Mis datos, S6d Términos y privacidad,
 * S6e Borrar mi cuenta, S6h Tamaño de letra y el tema claro/oscuro.
 */

const isoDateTimeSchema = z.iso.datetime({ offset: true });

// ── Respuestas ─────────────────────────────────────────────────────────────

/** `GET /v1/me` (y respuesta de `PATCH /v1/me`). */
export const meSchema = z.object({
  id: z.uuid(),
  /** Nombre y apellido por separado (Alan, fase 2). Las cuentas viejas pueden no tenerlos. */
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  /** «María González» (S6). */
  name: z.string(),
  /**
   * Su propio número (S6a «Tu teléfono», S7a «Te respondemos por mensaje al»). `display` ya va
   * formateado («+58 412 555 0134»). `null` si entró sin teléfono (Apple o Google).
   */
  phone: z.object({ e164: z.string(), display: z.string() }).nullable(),
  countryCode: z.string().nullable(),
  /** «Tu foto». Siempre `null` hasta que exista la subida a Storage (bucket `avatars`). */
  photoUrl: z.string().nullable(),
  themePref: themePrefSchema,
  fontScalePref: fontScalePrefSchema,
  /** Lo que aceptó al crear la cuenta (S6d «Los aceptaste el 15 de octubre de 2026»). */
  terms: z.object({ version: z.string(), acceptedAt: isoDateTimeSchema }).nullable(),
  /** «Ganaste $124.80 en Billete» (S6): todo lo que pasó a «Tu dinero» por videos. */
  totalEarnedCents: amountCentsSchema,
  currency: currencySchema,
});
export type Me = z.infer<typeof meSchema>;

/** `GET /v1/me/terms` (S6d). */
export const termsStatusSchema = z.object({
  accepted: z
    .object({
      version: z.string(),
      acceptedAt: isoDateTimeSchema,
      /** «Leer los Términos completos». `null` si esa versión no está publicada. */
      url: z.string().nullable(),
    })
    .nullable(),
  /** La versión vigente para su país. */
  current: z.object({ version: z.string(), url: z.string().nullable() }),
  /** `false`: aceptó otra versión. Pedir que acepte la nueva todavía no está diseñado. */
  upToDate: z.boolean(),
});
export type TermsStatus = z.infer<typeof termsStatusSchema>;

/**
 * Por qué no se puede borrar la cuenta ahora:
 * - `payout_in_flight`: tiene un retiro en camino (S5·→); hay que esperar a que llegue o falle.
 */
export const ACCOUNT_DELETION_BLOCKERS = ['payout_in_flight'] as const;
export const accountDeletionBlockerSchema = z.enum(ACCOUNT_DELETION_BLOCKERS);
export type AccountDeletionBlocker = z.infer<typeof accountDeletionBlockerSchema>;

/**
 * `GET /v1/me/deletion` (S6e antes de confirmar): el aviso «Todavía tienes $22.50 · Retíralo
 * antes» y si «Primero retirar mi dinero» va como botón principal.
 */
export const accountDeletionCheckSchema = z.object({
  currency: currencySchema,
  /** «Tu dinero». */
  availableCents: amountCentsSchema,
  /** «En camino» (videos que todavía cuentan vistas). */
  pendingCents: amountCentsSchema,
  /** `true` si borrar la cuenta deja dinero sin cobrar (S6e en ámbar). */
  hasMoney: z.boolean(),
  blockedBy: accountDeletionBlockerSchema.nullable(),
  canDelete: z.boolean(),
});
export type AccountDeletionCheck = z.infer<typeof accountDeletionCheckSchema>;

export const accountDeletedResponseSchema = z.object({ deleted: z.literal(true) });
export type AccountDeletedResponse = z.infer<typeof accountDeletedResponseSchema>;

// ── Peticiones ─────────────────────────────────────────────────────────────

/**
 * `PATCH /v1/me` (S6a «Guardar cambios», S6h y el tema). Solo lo que cambia; al menos un campo.
 * El teléfono no se cambia aquí: va por «¿Cambiaste de número?» (R2d).
 */
export const meUpdateSchema = z
  .strictObject({
    firstName: personNameSchema.optional(),
    lastName: personNameSchema.optional(),
    themePref: themePrefSchema.optional(),
    fontScalePref: fontScalePrefSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    error: 'nothing_to_update',
  });
export type MeUpdate = z.infer<typeof meUpdateSchema>;

/**
 * `DELETE /v1/me` (S6e «Borrar mi cuenta»). La app repite el dinero que mostró en el aviso: si
 * cambió mientras tanto (le llegó un pago), la API responde `ACCOUNT_BALANCE_CHANGED` y la app
 * vuelve a mostrarlo. Así nadie pierde dinero que no vio.
 */
export const accountDeleteSchema = z.strictObject({
  acknowledgedAvailableCents: z.int().nonnegative(),
  acknowledgedPendingCents: z.int().nonnegative(),
});
export type AccountDelete = z.infer<typeof accountDeleteSchema>;
