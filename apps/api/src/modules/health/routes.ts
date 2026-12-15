import type { Database } from '@billete/db';
import { AppError } from '@billete/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { pingDatabase } from './repository';

/**
 * `GET /health`: la API está viva. Lo usa Railway para saber si el servicio arrancó.
 * `GET /health/ready`: además llega a la base de datos. Si no, SERVICE_UNAVAILABLE (503) con la
 * forma de error de siempre.
 */
export function healthRoutes(db?: Database) {
  return new Hono<AppEnv>()
    .get('/', (c) => c.json({ status: 'ok' as const }))
    .get('/ready', async (c) => {
      if (!db) throw new AppError('SERVICE_UNAVAILABLE', 'sin base de datos');
      try {
        await pingDatabase(db);
      } catch (error) {
        c.get('logger').error({ err: error }, 'la base de datos no responde');
        throw new AppError('SERVICE_UNAVAILABLE', 'la base de datos no responde');
      }
      return c.json({ status: 'ok' as const });
    });
}
