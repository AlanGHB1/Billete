import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/min';
import { z } from 'zod';

/**
 * Reglas del login con teléfono (CLAUDE.md §7), las mismas en la app y en la API (§0.4):
 * la app las usa para avisar antes de enviar; la API, para decidir.
 */

/**
 * Versión de los Términos que se acepta al crear la cuenta (Alan: «2026-12-v1», provisional).
 * Debe existir en `terms_versions` (seed base). Al publicar otra, se cambia aquí y en el seed.
 */
export const CURRENT_TERMS_VERSION = '2026-12-v1';

/** Dígitos del código de un solo uso (decisiones.md, 2026-12-07). */
export const OTP_LENGTH = 6;

/** Dónde se monta Better Auth en la API (CLAUDE.md §7). */
export const AUTH_BASE_PATH = '/api/auth';
/** Por dónde se manda el código: `whatsapp` o `sms`. Better Auth no deja campos extra en el cuerpo. */
export const OTP_CHANNEL_HEADER = 'x-otp-channel';
/** `login` desde «Entrar» (R2b): si el número no tiene cuenta, no se crea (NEEDS_SIGN_UP). */
export const AUTH_INTENT_HEADER = 'x-auth-intent';

/** Por dónde llega el código: lo elige la persona (decisiones.md, 2026-12-07). */
export const OTP_CHANNELS = ['whatsapp', 'sms'] as const;
export const otpChannelSchema = z.enum(OTP_CHANNELS);
export type OtpChannel = z.infer<typeof otpChannelSchema>;

/** Exactamente 6 dígitos. */
export const otpCodeSchema = z
  .string()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), { error: 'otp_format' });

/** El mismo patrón que el check `users_phone_e164_format` de la base de datos. */
export const E164_PATTERN = /^\+[1-9][0-9]{6,14}$/;

/** Código de país ISO de 2 letras en mayúscula: «VE», «US». */
export const countryCodeSchema = z.string().regex(/^[A-Z]{2}$/, { error: 'country_format' });

/**
 * Convierte lo que escribió la persona en formato E.164 («+584125550134»), o `null` si el número
 * no es válido. `defaultCountry` se usa cuando lo escribió sin prefijo («0412 555 0134»).
 */
export function normalizePhone(input: string, defaultCountry?: string): string | null {
  const parsed = parsePhoneNumberFromString(input, defaultCountry as CountryCode | undefined);
  if (!parsed?.isValid()) return null;
  const e164 = parsed.number;
  return E164_PATTERN.test(e164) ? e164 : null;
}

/**
 * País del número («VE»), o `undefined` si no se sabe. Solo sirve para **proponer** el país
 * («¿Vives en Venezuela?»): la persona lo confirma y la API decide si está activo.
 */
export function detectCountry(phoneE164: string): string | undefined {
  return parsePhoneNumberFromString(phoneE164)?.country;
}

/** Número para leer: «+58 414 228 9071». Si no se entiende, lo devuelve tal cual. */
export function formatPhone(phoneE164: string): string {
  return parsePhoneNumberFromString(phoneE164)?.formatInternational() ?? phoneE164;
}

/**
 * Todos los países con número de teléfono y su prefijo internacional (`{ code: 'VE', dialCode: '+58' }`),
 * según libphonenumber. Sirve para elegir el prefijo al escribir el número; que un país aparezca
 * aquí **no** significa que Billete esté activo allí (eso lo decide la API).
 */
export function listDialCodes(): { code: string; dialCode: string }[] {
  return getCountries().map((code) => ({ code, dialCode: `+${getCountryCallingCode(code)}` }));
}

/** Número ya normalizado y válido. */
export const phoneE164Schema = z
  .string()
  .regex(E164_PATTERN, { error: 'phone_format' })
  .refine((value) => normalizePhone(value) === value, { error: 'phone_invalid' });

/** Nombre o apellido: de 1 a 60 caracteres, sin espacios a los lados. */
/** Largo máximo de un nombre o un apellido. La app no deja escribir más. */
export const PERSON_NAME_MAX_LENGTH = 60;
export const personNameSchema = z
  .string()
  .trim()
  .min(1, { error: 'name_required' })
  .max(PERSON_NAME_MAX_LENGTH);

/** Lo que manda la app al crear la cuenta (R2), además del código. */
export const signUpSchema = z.object({
  firstName: personNameSchema,
  lastName: personNameSchema,
  phoneNumber: phoneE164Schema,
  countryCode: countryCodeSchema,
  channel: otpChannelSchema,
  /** «Tengo 18 años o más»: tiene que estar marcada. */
  isAdultConfirmed: z.literal(true, { error: 'terms_not_accepted' }),
  /** Versión de los términos aceptados (provisional: «2026-12-v1»). */
  termsVersionAccepted: z.string().min(1),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

/**
 * Lo que la app usa de `GET /api/auth/get-session`. Better Auth manda más campos; estos son los
 * que necesita la app. `null`: el token no vale (caducó o se cerró la sesión).
 */
export const authSessionSchema = z
  .object({
    user: z.object({
      id: z.string(),
      name: z.string(),
      firstName: z.string().nullish(),
      countryCode: z.string().nullish(),
    }),
  })
  .nullable();
export type AuthSession = z.infer<typeof authSessionSchema>;
