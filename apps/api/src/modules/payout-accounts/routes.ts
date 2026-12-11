import type { Database } from '@billete/db';
import { idSchema, payoutAccountCreateSchema, type PayoutAccount } from '@billete/shared';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';
import { currentUserId } from '../../lib/account-holder';
import {
  IDEMPOTENT_REPLAYED_HEADER,
  readIdempotencyKey,
  runIdempotent,
} from '../../lib/idempotency';
import { validate } from '../../lib/validate';
import { requireSession } from '../../middleware/session';
import type { MoneyDeps } from '../../money-deps';
import type { AppEnv } from '../../types';
import { createAccount, listAccounts, listMethods, removeAccount } from './service';

/**
 * Se monta en `/v1/me`:
 * - `GET /payout-methods`: métodos activos en el país, con comisión, mínimo y tiempo de llegada.
 * - `GET /payout-accounts`: cuentas activas, siempre enmascaradas.
 * - `POST /payout-accounts` (con `Idempotency-Key`): la primera cuenta para cobrar.
 * - `DELETE /payout-accounts/:id`: la archiva.
 */
export function payoutAccountRoutes(db: Database, deps: MoneyDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .get('/payout-methods', async (c) => c.json(await listMethods(db, currentUserId(c))))
    .get('/payout-accounts', async (c) => c.json(await listAccounts(db, currentUserId(c))))
    .post('/payout-accounts', validate('json', payoutAccountCreateSchema), async (c) => {
      const userId = currentUserId(c);
      const input = c.req.valid('json');
      const result = await runIdempotent<PayoutAccount>(
        db,
        {
          userId,
          scope: 'POST /v1/me/payout-accounts',
          key: readIdempotencyKey(c.req.raw.headers),
          request: input,
        },
        async (tx) => ({ status: 201, body: await createAccount(tx, deps, userId, input) }),
      );
      if (result.replayed) c.header(IDEMPOTENT_REPLAYED_HEADER, 'true');
      return c.json(result.body, result.status as ContentfulStatusCode);
    })
    .delete('/payout-accounts/:id', validate('param', z.object({ id: idSchema })), async (c) => {
      await removeAccount(db, deps, currentUserId(c), c.req.valid('param').id);
      return c.body(null, 204);
    });
}
