import { ERRORS, isErrorCode, type ErrorCode } from '@billete/shared';
import { ApiError } from './apiClient';

export type ErrorMessageKey =
  | (typeof ERRORS)[ErrorCode]['userMessageKey']
  | 'errors:offline'
  | 'errors:api_not_configured'
  | 'errors:unknown';

/**
 * Qué texto ver para un error (namespace `errors`): la app traduce el `code` de la API
 * (CLAUDE.md §4). Un código que esta versión no conoce muestra el texto genérico.
 */
export function errorMessageKey(error: unknown): ErrorMessageKey {
  if (error instanceof ApiError) {
    if (error.code === 'offline') return 'errors:offline';
    if (error.code === 'not_configured') return 'errors:api_not_configured';
    if (isErrorCode(error.code)) return ERRORS[error.code].userMessageKey;
  }
  return 'errors:unknown';
}

/** El código del error, si vino de la API: `OTP_INVALID`, `offline`… */
export function errorCodeOf(error: unknown): string | undefined {
  return error instanceof ApiError ? error.code : undefined;
}
