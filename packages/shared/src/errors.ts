import { z } from 'zod';

/**
 * Códigos de error de la API. La API responde siempre `{ error: { code, message } }`
 * y la app traduce `code` con la clave `userMessageKey` (namespace i18n `errors`).
 *
 * Aquí van los generales. Cada módulo agrega los suyos cuando se construye
 * (ej. `PAYOUT_BELOW_MINIMUM` en la Fase 7).
 */
export const ERRORS = {
  VALIDATION_ERROR: { httpStatus: 400, userMessageKey: 'errors:validation_error' },
  UNAUTHORIZED: { httpStatus: 401, userMessageKey: 'errors:unauthorized' },
  FORBIDDEN: { httpStatus: 403, userMessageKey: 'errors:forbidden' },
  NOT_FOUND: { httpStatus: 404, userMessageKey: 'errors:not_found' },
  CONFLICT: { httpStatus: 409, userMessageKey: 'errors:conflict' },
  /** Transición de estado no permitida por la máquina de estados (`state.ts`). */
  INVALID_TRANSITION: { httpStatus: 409, userMessageKey: 'errors:invalid_transition' },
  /** Falta el header `Idempotency-Key` en un endpoint que mueve dinero o crea cosas. */
  IDEMPOTENCY_KEY_REQUIRED: { httpStatus: 400, userMessageKey: 'errors:idempotency_key_required' },
  /** Misma `Idempotency-Key` con un cuerpo distinto al de la primera vez. */
  IDEMPOTENCY_KEY_MISMATCH: { httpStatus: 422, userMessageKey: 'errors:idempotency_key_mismatch' },
  /** El cuerpo de la petición pasa el límite. Los archivos van a Storage con URL firmada. */
  PAYLOAD_TOO_LARGE: { httpStatus: 413, userMessageKey: 'errors:payload_too_large' },
  RATE_LIMITED: { httpStatus: 429, userMessageKey: 'errors:rate_limited' },
  INTERNAL_ERROR: { httpStatus: 500, userMessageKey: 'errors:internal_error' },
} as const satisfies Record<string, { httpStatus: number; userMessageKey: `errors:${string}` }>;

export type ErrorCode = keyof typeof ERRORS;
export const ERROR_CODES = Object.keys(ERRORS) as ErrorCode[];

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERRORS, value);
}

/**
 * Error de negocio tipado. Lo lanza la API; el `errorHandler` lo convierte en
 * `{ error: { code, message } }` con su `httpStatus`.
 *
 * `message` es para quien programa (logs, depuración). **Nunca lleva datos personales.**
 * Lo que ve la persona sale de `userMessageKey`.
 */
export class AppError extends Error {
  override readonly name = 'AppError';
  readonly code: ErrorCode;
  readonly httpStatus: number;
  readonly userMessageKey: string;

  constructor(code: ErrorCode, message?: string, options?: { cause?: unknown }) {
    super(message ?? code, options);
    this.code = code;
    this.httpStatus = ERRORS[code].httpStatus;
    this.userMessageKey = ERRORS[code].userMessageKey;
  }

  toResponse(): ApiErrorResponse {
    return { error: { code: this.code, message: this.message } };
  }
}

/**
 * Forma de una respuesta de error. `code` es `string` y no el enum a propósito:
 * una versión vieja de la app debe poder leer códigos nuevos que agregue la API
 * (y mostrar el mensaje genérico con `isErrorCode`).
 */
export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
