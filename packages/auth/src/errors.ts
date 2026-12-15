import { ERRORS, isErrorCode, type ApiErrorResponse, type ErrorCode } from '@billete/shared';

/** Códigos propios de Better Auth → los nuestros (`packages/shared/src/errors.ts`). */
const BETTER_AUTH_CODES: Record<string, ErrorCode> = {
  INVALID_OTP: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  // No hay código pendiente (ya se usó o nunca se pidió): lo mismo que caducado, pedir otro.
  OTP_NOT_FOUND: 'OTP_EXPIRED',
  TOO_MANY_ATTEMPTS: 'OTP_TOO_MANY_ATTEMPTS',
  INVALID_PHONE_NUMBER: 'VALIDATION_ERROR',
};

const STATUS_CODES: Partial<Record<number, ErrorCode>> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

/**
 * Convierte un error de Better Auth (`{ code, message }`) en el formato de la API
 * (`{ error: { code, message } }`, CLAUDE.md §4) y su código HTTP.
 * El mensaje de Better Auth no se reenvía: puede ser en inglés o dar pistas internas.
 */
export function toAppErrorBody(
  status: number,
  body: unknown,
): { status: number; body: ApiErrorResponse } {
  const raw = typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined;
  const code: ErrorCode = isErrorCode(raw)
    ? raw
    : ((typeof raw === 'string' ? BETTER_AUTH_CODES[raw] : undefined) ??
      STATUS_CODES[status] ??
      'INTERNAL_ERROR');
  return { status: ERRORS[code].httpStatus, body: { error: { code, message: code } } };
}
