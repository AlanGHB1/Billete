import type { MiddlewareHandler } from 'hono';
import type { Logger } from '../lib/logger';
import type { AppEnv } from '../types';

/**
 * Pone en el contexto un logger con el `requestId` y registra cada petición: método, ruta (sin
 * la query, que puede traer datos), estado y duración. Nunca el cuerpo ni los headers.
 */
export function requestLogger(logger: Logger): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const child = logger.child({ requestId: c.get('requestId') });
    c.set('logger', child);
    const start = performance.now();
    await next();
    child.info(
      {
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        durationMs: Math.round(performance.now() - start),
      },
      'petición',
    );
  };
}
