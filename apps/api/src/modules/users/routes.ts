import type { Database } from '@billete/db';
import { accountDeleteSchema, meUpdateSchema } from '@billete/shared';
import { Hono } from 'hono';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { requireSession } from '../../middleware/session';
import type { AppEnv } from '../../types';
import * as service from './service';

/**
 * Perfil y ajustes, montado en `/v1/me` (todo con sesión):
 *
 * - `GET    /`           S6 y S6a: nombre, teléfono, país, tema, tamaño de letra, términos
 * - `PATCH  /`           S6a «Guardar cambios», S6h y el tema
 * - `GET    /terms`      S6d: lo que aceptó y la versión vigente
 * - `GET    /deletion`   S6e: dinero que queda y si algo impide borrar
 * - `DELETE /`           S6e «Borrar mi cuenta» (repite el dinero que vio)
 *
 * Borrar no pide `Idempotency-Key`: después de borrar no queda sesión, y repetirlo responde
 * `UNAUTHORIZED` sin hacer nada más.
 */
export function profileRoutes(db: Database) {
  return new Hono<AppEnv>()
    .get('/', requireSession, async (c) => c.json(await service.getMe(db, currentUserId(c))))
    .patch('/', requireSession, validate('json', meUpdateSchema), async (c) => {
      const input = c.req.valid('json');
      return c.json(await service.updateMe(db, currentUserId(c), input));
    })
    .get('/terms', requireSession, async (c) =>
      c.json(await service.getTerms(db, currentUserId(c))),
    )
    .get('/deletion', requireSession, async (c) =>
      c.json(await service.getDeletionCheck(db, currentUserId(c))),
    )
    .delete('/', requireSession, validate('json', accountDeleteSchema), async (c) => {
      const input = c.req.valid('json');
      return c.json(await service.deleteAccount(db, currentUserId(c), input, new Date()));
    });
}
