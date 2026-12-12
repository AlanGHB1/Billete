import type { Database } from '@billete/db';
import {
  idSchema,
  paginationQuerySchema,
  payoutCreateSchema,
  payoutMethodSchema,
  type Payout,
} from '@billete/shared';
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
import { getPayout, handleWebhook, listPayouts, processPayout, requestPayout } from './service';

/**
 * Se monta en `/v1/payouts`:
 * - `POST /` (con `Idempotency-Key`): pedir un retiro. Responde 201 con el retiro en `requested`;
 *   el mismo pedido repetido devuelve la misma respuesta y no mueve dinero otra vez.
 * - `GET /`: «Tus retiros» (S6b), paginado por cursor.
 * - `GET /:id`: un retiro (S5·→, S5·!).
 */
export function payoutRoutes(db: Database, deps: MoneyDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .post('/', validate('json', payoutCreateSchema), async (c) => {
      const userId = currentUserId(c);
      const input = c.req.valid('json');
      const key = readIdempotencyKey(c.req.raw.headers);
      const result = await runIdempotent<Payout>(
        db,
        { userId, scope: 'POST /v1/payouts', key, request: input },
        async (tx) => ({ status: 201, body: await requestPayout(tx, userId, key, input) }),
      );

      // Sin worker todavía (CLAUDE.md §10 `payouts.process`): se manda al proveedor aquí, ya
      // confirmado el pedido. Es idempotente; si falla, el pedido sigue guardado.
      try {
        await processPayout(db, deps, result.body.id, c.get('logger'));
      } catch (error) {
        c.get('logger').error(
          { payoutId: result.body.id, errorName: (error as Error).name },
          'no se pudo mandar el retiro al proveedor',
        );
      }

      if (result.replayed) c.header(IDEMPOTENT_REPLAYED_HEADER, 'true');
      return c.json(result.body, result.status as ContentfulStatusCode);
    })
    .get('/', validate('query', paginationQuerySchema), async (c) =>
      c.json(await listPayouts(db, currentUserId(c), c.req.valid('query'))),
    )
    .get('/:id', validate('param', z.object({ id: idSchema })), async (c) =>
      c.json(await getPayout(db, currentUserId(c), c.req.valid('param').id)),
    );
}

/**
 * `POST /v1/webhooks/:provider` (`paypal` | `binance`). Sin sesión: lo autentica la firma del
 * proveedor. Responde 200 en cuanto el evento queda guardado.
 */
export function payoutWebhookRoutes(db: Database, deps: MoneyDeps) {
  return new Hono<AppEnv>().post(
    '/:provider',
    validate('param', z.object({ provider: payoutMethodSchema })),
    async (c) => {
      const { duplicate } = await handleWebhook(
        db,
        deps,
        c.req.valid('param').provider,
        await c.req.text(),
        c.req.raw.headers,
        c.get('logger'),
      );
      return c.json({ received: true, duplicate });
    },
  );
}
