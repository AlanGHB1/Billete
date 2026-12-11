import type { Database } from '@billete/db';
import { paginationQuerySchema } from '@billete/shared';
import { Hono } from 'hono';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { requireSession } from '../../middleware/session';
import type { MoneyDeps } from '../../money-deps';
import type { AppEnv } from '../../types';
import { getBalance, listMovements, listPendingEarnings } from './service';

/**
 * Se monta en `/v1/me` (CLAUDE.md §11):
 * - `GET /balance`: la tarjeta Billetera, el mínimo, «Te faltan $X» y el aviso de retiro.
 * - `GET /movements?cursor=&limit=`: «Movimientos» de «Tu dinero».
 * - `GET /pending-earnings`: por qué hay dinero «en camino» y cuándo pasa a «Tu dinero».
 */
export function walletRoutes(db: Database, deps: MoneyDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .get('/balance', async (c) => c.json(await getBalance(db, deps, currentUserId(c))))
    .get('/movements', validate('query', paginationQuerySchema), async (c) =>
      c.json(await listMovements(db, currentUserId(c), c.req.valid('query'))),
    )
    .get('/pending-earnings', async (c) => c.json(await listPendingEarnings(db, currentUserId(c))));
}
