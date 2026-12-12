import type { Database } from '@billete/db';
import {
  deviceRegisterSchema,
  deviceRemoveSchema,
  notificationSettingsSchema,
  notificationsReadSchema,
  paginationQuerySchema,
} from '@billete/shared';
import { Hono } from 'hono';
import { currentUserId } from '../../lib/account-holder';
import { validate } from '../../lib/validate';
import { requireSession } from '../../middleware/session';
import type { AppEnv } from '../../types';
import * as service from './service';

/**
 * Notificaciones (fase 8), montado en `/v1/me` (todo con sesión):
 *
 * - `GET  /notifications`               S8, de la más nueva a la más vieja (`?cursor=&limit=`)
 * - `GET  /notifications/unread-count`  punto rojo de la campana de S1
 * - `POST /notifications/read`          `{ ids }` (al tocar una) o `{ all: true }` (al salir de S8)
 * - `GET|PUT /notification-settings`    los cuatro interruptores de S6g
 * - `PUT|DELETE /devices`               token push del teléfono (S4d · cerrar sesión)
 *
 * Marcar como leídas, los ajustes y los teléfonos ya son idempotentes: no piden `Idempotency-Key`.
 */
export function notificationRoutes(db: Database) {
  return new Hono<AppEnv>()
    .get('/notifications', requireSession, validate('query', paginationQuerySchema), async (c) => {
      const query = c.req.valid('query');
      return c.json(await service.listNotifications(db, { userId: currentUserId(c), ...query }));
    })
    .get('/notifications/unread-count', requireSession, async (c) =>
      c.json(await service.unreadCount(db, currentUserId(c))),
    )
    .post(
      '/notifications/read',
      requireSession,
      validate('json', notificationsReadSchema),
      async (c) => {
        const request = c.req.valid('json');
        return c.json(
          await service.markRead(db, { userId: currentUserId(c), request }, new Date()),
        );
      },
    )
    .get('/notification-settings', requireSession, async (c) =>
      c.json(await service.getSettings(db, currentUserId(c))),
    )
    .put(
      '/notification-settings',
      requireSession,
      validate('json', notificationSettingsSchema),
      async (c) => {
        const settings = c.req.valid('json');
        return c.json(await service.putSettings(db, currentUserId(c), settings));
      },
    )
    .put('/devices', requireSession, validate('json', deviceRegisterSchema), async (c) => {
      const input = c.req.valid('json');
      return c.json(await service.registerDevice(db, currentUserId(c), input, new Date()));
    })
    .delete('/devices', requireSession, validate('json', deviceRemoveSchema), async (c) => {
      const { expoPushToken } = c.req.valid('json');
      return c.json(await service.removeDevice(db, currentUserId(c), expoPushToken));
    });
}
