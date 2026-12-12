import type { Database } from '@billete/db';
import {
  conversationListQuerySchema,
  idSchema,
  messageCreateSchema,
  paginationQuerySchema,
  supportConversationCreateSchema,
} from '@billete/shared';
import { Hono } from 'hono';
import { z } from 'zod';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { idempotency } from '../../middleware/idempotency';
import { requireSession } from '../../middleware/session';
import type { AppEnv } from '../../types';
import * as service from './service';

const idParamSchema = z.object({ id: idSchema });

/**
 * «Escríbenos» y conversaciones (fase 8), montado en `/v1/me` (todo con sesión):
 *
 * - `GET  /conversations`                mis conversaciones (`?type=&cursor=&limit=`)
 * - `POST /conversations`                S7a «Enviar» → S7b (`Idempotency-Key`)
 * - `GET  /conversations/:id/messages`   mensajes, del más nuevo al más viejo
 * - `POST /conversations/:id/messages`   seguir la conversación (`Idempotency-Key`)
 *
 * Las respuestas del equipo no tienen ruta: entran por `service.replyAsStaff` (panel, fase 5).
 */
export function conversationRoutes(db: Database) {
  return new Hono<AppEnv>()
    .get(
      '/conversations',
      requireSession,
      validate('query', conversationListQuerySchema),
      async (c) => {
        const query = c.req.valid('query');
        return c.json(await service.listConversations(db, { userId: currentUserId(c), ...query }));
      },
    )
    .post(
      '/conversations',
      requireSession,
      idempotency(db),
      validate('json', supportConversationCreateSchema),
      async (c) => {
        const input = c.req.valid('json');
        const body = await service.createSupportConversation(
          db,
          { userId: currentUserId(c), ...input },
          new Date(),
        );
        return c.json(body);
      },
    )
    .get(
      '/conversations/:id/messages',
      requireSession,
      validate('param', idParamSchema),
      validate('query', paginationQuerySchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const query = c.req.valid('query');
        return c.json(
          await service.listMessages(db, {
            userId: currentUserId(c),
            conversationId: id,
            ...query,
          }),
        );
      },
    )
    .post(
      '/conversations/:id/messages',
      requireSession,
      validate('param', idParamSchema),
      idempotency(db),
      validate('json', messageCreateSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const input = c.req.valid('json');
        const body = await service.sendMessage(
          db,
          { userId: currentUserId(c), conversationId: id, ...input },
          new Date(),
        );
        return c.json(body);
      },
    );
}

/**
 * Chat con el admin de un trabajo (S4g), montado en `/v1/campaigns` (sesión y haber tomado el
 * trabajo):
 *
 * - `GET  /:id/chat`            cabecera: trabajo, admin y conversación (si ya existe)
 * - `POST /:id/chat/messages`   «Escribe tu pregunta…» (`Idempotency-Key`)
 */
export function campaignChatRoutes(db: Database) {
  return new Hono<AppEnv>()
    .get('/:id/chat', requireSession, validate('param', idParamSchema), async (c) => {
      const { id } = c.req.valid('param');
      return c.json(
        await service.getCampaignChat(db, { userId: currentUserId(c), campaignId: id }),
      );
    })
    .post(
      '/:id/chat/messages',
      requireSession,
      validate('param', idParamSchema),
      idempotency(db),
      validate('json', messageCreateSchema),
      async (c) => {
        const { id } = c.req.valid('param');
        const input = c.req.valid('json');
        const body = await service.sendCampaignChatMessage(
          db,
          { userId: currentUserId(c), campaignId: id, ...input },
          new Date(),
        );
        return c.json(body);
      },
    );
}
