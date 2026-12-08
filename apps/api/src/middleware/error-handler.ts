import { AppError, type ErrorCode } from '@billete/shared';
import type { Context, ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { Logger } from '../lib/logger';
import type { AppEnv } from '../types';

/** Errores HTTP de Hono (o de un middleware) que tienen un código propio. */
const HTTP_STATUS_TO_CODE: Partial<Record<number, ErrorCode>> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'RATE_LIMITED',
};

function respond(c: Context<AppEnv>, error: AppError) {
  return c.json(error.toResponse(), error.httpStatus as ContentfulStatusCode);
}

/**
 * Convierte cualquier error en `{ error: { code, message } }` (CLAUDE.md §4).
 * - `AppError`: se responde tal cual (su mensaje es para quien programa, sin datos personales).
 * - `HTTPException`: se traduce al código equivalente.
 * - Cualquier otra cosa: se registra completa en el log y se responde `INTERNAL_ERROR` sin
 *   detalles, para no filtrar nada interno.
 */
export function errorHandler(fallbackLogger: Logger): ErrorHandler<AppEnv> {
  return (error, c) => {
    const logger = c.get('logger') ?? fallbackLogger;

    if (error instanceof AppError) {
      if (error.httpStatus >= 500) logger.error({ err: error }, 'error de la aplicación');
      return respond(c, error);
    }

    if (error instanceof HTTPException) {
      const code = HTTP_STATUS_TO_CODE[error.status];
      if (code) return respond(c, new AppError(code));
    }

    logger.error({ err: error }, 'error no controlado');
    return respond(c, new AppError('INTERNAL_ERROR'));
  };
}

export const notFoundHandler: NotFoundHandler<AppEnv> = (c) =>
  respond(c, new AppError('NOT_FOUND', 'Ruta no encontrada'));
