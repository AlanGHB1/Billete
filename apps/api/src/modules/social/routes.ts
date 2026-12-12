import type { Database } from '@billete/db';
import { socialAccountConnectSchema, socialPlatformParamSchema } from '@billete/shared';
import { Hono } from 'hono';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { idempotency } from '../../middleware/idempotency';
import { requireSession } from '../../middleware/session';
import type { PublishDeps } from '../../publish-deps';
import type { AppEnv } from '../../types';
import { connectAccount, disconnectAccount, listAccounts } from './service';

/**
 * Redes conectadas, montado en `/v1/me/social-accounts` (sesión obligatoria):
 *
 * - `GET    /`           S4c / S6c «Mis redes»: las conectadas (sin tokens).
 * - `POST   /`           S4b «Conectar» `{ platform, code, redirectUri? }` (+ `Idempotency-Key`).
 *                        201 si es nueva; 200 si vuelve a conectar la misma cuenta.
 * - `DELETE /:platform`  S6c «Desconectar TikTok». 204.
 */
export function socialRoutes(db: Database, deps: PublishDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .get('/', async (c) => c.json(await listAccounts(db, currentUserId(c))))
    .post('/', idempotency(db), validate('json', socialAccountConnectSchema), async (c) => {
      const result = await connectAccount(db, deps, currentUserId(c), c.req.valid('json'));
      return c.json(result.account, result.created ? 201 : 200);
    })
    .delete('/:platform', validate('param', socialPlatformParamSchema), async (c) => {
      await disconnectAccount(db, currentUserId(c), c.req.valid('param').platform);
      return c.body(null, 204);
    });
}
