import { z } from 'zod';
import { countryCodeSchema } from './auth';
import { payoutMethodSchema } from './enums';

/**
 * Un país donde Billete funciona (`GET /v1/countries`): lo usan Crear cuenta (R2) y la hoja de
 * país (R2f). La lista la decide la base de datos, no la app.
 */
export const countrySchema = z.object({
  /** ISO de 2 letras: «VE». */
  code: countryCodeSchema,
  /** Nombre en español, como está en la base de datos. */
  name: z.string().min(1),
  /** Prefijo internacional: «+58». */
  dialCode: z.string().regex(/^\+[0-9]{1,4}$/),
  /** Cómo se cobra allí, solo los métodos activos. */
  payoutMethods: z.array(payoutMethodSchema),
  /**
   * Desde cuánto se puede retirar (el más bajo de sus métodos activos), en centavos de USD.
   * `null` si aún no tiene métodos. Lo muestra «Así funciona» (R3).
   */
  minPayoutCents: z.number().int().positive().nullable(),
});
export type Country = z.infer<typeof countrySchema>;

/** Respuesta de `GET /v1/countries`. */
export const countryListSchema = z.object({ items: z.array(countrySchema) });
export type CountryList = z.infer<typeof countryListSchema>;
