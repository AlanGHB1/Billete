import type { Database } from '@billete/db';
import { kycUpsertSchema } from '@billete/shared';
import { Hono } from 'hono';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { requireSession } from '../../middleware/session';
import type { MoneyDeps } from '../../money-deps';
import type { AppEnv } from '../../types';
import { getKyc, upsertKyc } from './service';

/**
 * Se monta en `/v1/me/kyc`:
 * - `GET`: «Tus datos» enmascarados y su estado (`missing` | `pending` | `verified`).
 * - `PUT`: guardarlos o corregirlos. Es idempotente por naturaleza (el mismo cuerpo deja lo
 *   mismo), por eso no pide `Idempotency-Key`.
 */
export function kycRoutes(db: Database, deps: MoneyDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .get('/', async (c) => c.json(await getKyc(db, deps, currentUserId(c))))
    .put('/', validate('json', kycUpsertSchema), async (c) =>
      c.json(await upsertKyc(db, deps, currentUserId(c), c.req.valid('json'))),
    );
}
