import type { Database } from '@billete/db';
import {
  accessRequestCreateSchema,
  idSchema,
  jobListQuerySchema,
  paginationQuerySchema,
} from '@billete/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { validate } from '../../lib/validate';
import { idempotency } from '../../middleware/idempotency';
import { requireSession } from '../../middleware/session';
import type { AppEnv } from '../../types';
import * as service from './service';

/**
 * Trabajos (Fase 3), montado en `/v1/campaigns`. Las lecturas no piden sesión («Solo mirar»):
 * sin sesión, las privadas salen con candado y sin datos; con sesión, cada trabajo trae `viewer`.
 *
 * - `GET  /`                      lista de S0a / S2 (`?category=&cursor=&limit=`)
 * - `GET  /:id`                   detalle de S3 (y cabecera de S2b)
 * - `POST /:id/join`              «Quiero este trabajo» (sesión + `Idempotency-Key`)
 * - `POST /:id/access-requests`   «Pedir acceso», con código opcional (sesión + `Idempotency-Key`)
 * - `PUT|DELETE /:id/slot-alert`  «Avísame si se abren lugares» (sesión)
 */
const idParamSchema = z.object({ id: idSchema });

/** Quien hace la petición, o `null`. Sin Better Auth configurado (algunos tests) no hay sesión. */
const userIdOf = (user: { id: string } | null | undefined) => user?.id ?? null;

/** Para rutas detrás de `requireSession`: ahí la sesión siempre existe. */
function sessionUserId(user: { id: string } | null | undefined): string {
  const id = userIdOf(user);
  if (!id) throw new Error('requireSession debe ir antes');
  return id;
}

export function campaignRoutes(db: Database, now: () => Date = () => new Date()) {
  return new Hono<AppEnv>()
    .get('/', validate('query', jobListQuerySchema), async (c) => {
      const query = c.req.valid('query');
      const body = await service.listJobs(db, { userId: userIdOf(c.get('user')), ...query }, now());
      return c.json(body);
    })
    .get('/:id', validate('param', idParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      const body = await service.getJob(
        db,
        { userId: userIdOf(c.get('user')), campaignId: id },
        now(),
      );
      return c.json(body);
    })
    .post(
      '/:id/join',
      requireSession,
      validate('param', idParamSchema),
      idempotency(db),
      async (c) => {
        const { id } = c.req.valid('param');
        const body = await service.joinJob(
          db,
          { userId: sessionUserId(c.get('user')), campaignId: id },
          now(),
        );
        return c.json(body);
      },
    )
    .post(
      '/:id/access-requests',
      requireSession,
      validate('param', idParamSchema),
      idempotency(db),
      validate('json', accessRequestCreateSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const { inviteCode } = c.req.valid('json');
        const body = await service.requestAccess(
          db,
          { userId: sessionUserId(c.get('user')), campaignId: id, inviteCode },
          now(),
        );
        return c.json(body);
      },
    )
    .put('/:id/slot-alert', requireSession, validate('param', idParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      const body = await service.enableSlotAlert(
        db,
        { userId: sessionUserId(c.get('user')), campaignId: id },
        now(),
      );
      return c.json(body);
    })
    .delete('/:id/slot-alert', requireSession, validate('param', idParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      const body = await service.disableSlotAlert(
        db,
        { userId: sessionUserId(c.get('user')), campaignId: id },
        now(),
      );
      return c.json(body);
    });
}

/**
 * Lo de la persona en Inicio (S1), montado en `/v1/me` (sesión obligatoria):
 *
 * - `GET /campaigns`   «Tus trabajos» (`?cursor=&limit=`)
 * - `GET /campaigns/:id`  «Mi trabajo» (S4 y S4·fin), solo si lo tomó
 * - `GET /next-step`   «Tu siguiente paso»
 */
export function meCampaignRoutes(db: Database, now: () => Date = () => new Date()) {
  return new Hono<AppEnv>()
    .get('/campaigns', requireSession, validate('query', paginationQuerySchema), async (c) => {
      const query = c.req.valid('query');
      const body = await service.listMyJobs(
        db,
        { userId: sessionUserId(c.get('user')), ...query },
        now(),
      );
      return c.json(body);
    })
    .get('/campaigns/:id', requireSession, validate('param', idParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      const body = await service.getMyWork(
        db,
        { userId: sessionUserId(c.get('user')), campaignId: id },
        now(),
      );
      return c.json(body);
    })
    .get('/next-step', requireSession, async (c) => {
      const body = await service.getNextStep(db, sessionUserId(c.get('user')), now());
      return c.json(body);
    });
}
