import { errorCodeOf } from '../../lib/errors';

/** Errores que son del código escrito: se muestran debajo de las 6 casillas. */
const CODE_ERRORS: ReadonlySet<string> = new Set([
  'OTP_INVALID',
  'OTP_EXPIRED',
  'OTP_TOO_MANY_ATTEMPTS',
]);

export function isCodeError(error: unknown): boolean {
  const code = errorCodeOf(error);
  return code !== undefined && CODE_ERRORS.has(code);
}
