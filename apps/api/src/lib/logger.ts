import { pino, type Logger } from 'pino';
import type { Env } from '../env';

export type { Logger };

/**
 * Campos que nunca se escriben en los logs (CLAUDE.md §0.6 y §13), estén donde estén.
 * La regla principal es no loguear cuerpos de peticiones ni datos de personas; esto es la red
 * de seguridad por si alguien lo hace sin querer.
 */
const SENSITIVE_KEYS = [
  'authorization',
  'cookie',
  'password',
  'token',
  'tokens',
  // El código de entrada (no `code` a secas: así se llaman también los códigos de error).
  'otp',
  'otp_code',
  'otpCode',
  'phone',
  'phone_e164',
  'phoneE164',
  // Login (fase 2): Better Auth llama así al número; tokens de Apple/Google; nombre y apellido.
  'phoneNumber',
  'idToken',
  'accessToken',
  'refreshToken',
  'set-cookie',
  'set-auth-token',
  'first_name',
  'firstName',
  'last_name',
  'lastName',
  'email',
  'document_number',
  'documentNumber',
  'address',
  'destination',
  'legal_name',
  'legalName',
];

export const REDACT_PATHS = SENSITIVE_KEYS.flatMap((key) => [key, `*.${key}`, `*.*.${key}`]);

/** Logger estructurado (JSON). En desarrollo, legible con pino-pretty. */
export function createLogger(env: Pick<Env, 'NODE_ENV' | 'LOG_LEVEL'>): Logger {
  return pino({
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    base: { service: 'api' },
    redact: { paths: REDACT_PATHS, censor: '[oculto]' },
    ...(env.NODE_ENV === 'development' ? { transport: { target: 'pino-pretty' } } : {}),
  });
}
