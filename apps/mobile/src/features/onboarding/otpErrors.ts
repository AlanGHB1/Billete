import { ApiError } from '../../lib/api';

/** Errores que son del código escrito: se muestran debajo de las 6 casillas (idea de Alan). */
const CODE_ERRORS: ReadonlySet<string> = new Set([
  'OTP_INVALID',
  'OTP_EXPIRED',
  'OTP_TOO_MANY_ATTEMPTS',
]);

/** ¿Es un error del código? Si no (sin conexión, país…), va sobre el botón principal. */
export function isCodeError(error: unknown): boolean {
  return error instanceof ApiError && CODE_ERRORS.has(error.code);
}
