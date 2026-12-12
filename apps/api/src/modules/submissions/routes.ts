import type { Database } from '@billete/db';
import {
  appealCreateSchema,
  idSchema,
  submissionCreateSchema,
  submissionListQuerySchema,
} from '@billete/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { idempotency } from '../../middleware/idempotency';
import { requireSession } from '../../middleware/session';
import type { PublishDeps } from '../../publish-deps';
import type { AppEnv } from '../../types';
import { appealSubmission, createSubmission, getMine, listMine } from './service';

const idParamSchema = z.object({ id: idSchema });

/**
 * Videos, montado en `/v1/submissions` (sesión obligatoria):
 *
 * - `POST /`             S4a «Enviar mi video» `{ campaignId, url, confirmedRuleIds }`
 *                        (+ `Idempotency-Key`). 201 `{ submission, isFirstSubmission }`.
 * - `GET  /:id`          S4·✕ un video, con el motivo y su apelación.
 * - `POST /:id/appeal`   S4·? «Pedir otra revisión» `{ reason, note? }` (+ `Idempotency-Key`). 201.
 *
 * La revisión del equipo no tiene ruta pública todavía (`review.ts`).
 */
export function submissionRoutes(db: Database, deps: PublishDeps) {
  return new Hono<AppEnv>()
    .use(requireSession)
    .post('/', idempotency(db), validate('json', submissionCreateSchema), async (c) =>
      c.json(await createSubmission(db, deps, currentUserId(c), c.req.valid('json')), 201),
    )
    .get('/:id', validate('param', idParamSchema), async (c) =>
      c.json(await getMine(db, currentUserId(c), c.req.valid('param').id)),
    )
    .post(
      '/:id/appeal',
      validate('param', idParamSchema),
      idempotency(db),
      validate('json', appealCreateSchema),
      async (c) => {
        const body = await appealSubmission(
          db,
          currentUserId(c),
          c.req.valid('param').id,
          c.req.valid('json'),
        );
        return c.json(body, 201);
      },
    );
}

/** «Tus videos» (S4), montado en `/v1/me`: `GET /submissions?campaignId=&cursor=&limit=`. */
export function meSubmissionRoutes(db: Database) {
  return new Hono<AppEnv>().get(
    '/submissions',
    requireSession,
    validate('query', submissionListQuerySchema),
    async (c) => c.json(await listMine(db, currentUserId(c), c.req.valid('query'))),
  );
}
