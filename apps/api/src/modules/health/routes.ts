import type { Database } from '@billete/db';
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/**
 * `GET /health`: la API está viva. Lo usa Railway para saber si el servicio arrancó.
 * `GET /health/ready`: además llega a la base de datos (si no, 503).
 */
export function healthRoutes(db?: Database) {
  return new Hono<AppEnv>()
    .get('/', (c) => c.json({ status: 'ok' as const }))
    .get('/ready', async (c) => {
      if (!db) return c.json({ status: 'unavailable' as const }, 503);
      try {
        await db.execute(sql`select 1`);
        return c.json({ status: 'ok' as const });
      } catch (error) {
        c.get('logger').error({ err: error }, 'la base de datos no responde');
        return c.json({ status: 'unavailable' as const }, 503);
      }
    });
}
