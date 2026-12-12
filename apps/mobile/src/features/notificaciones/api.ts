import {
  notificationListResponseSchema,
  unreadCountResponseSchema,
  type NotificationsRead,
} from '@billete/shared';
import { apiRequest } from '../../lib/api';
import { demoMarkRead, NOTIFICACIONES_PATHS } from './demo';

/**
 * Llamadas de Notificaciones (`apps/api/src/modules/notifications/routes.ts`, montado en `/v1/me`).
 * Todas con sesión; todo validado con `@billete/shared`.
 */

/** Notificaciones por página (CLAUDE.md §4: paginación por cursor). */
export const NOTIFICATIONS_PAGE_SIZE = 20;

/** S8: `GET /v1/me/notifications?limit=&cursor=`, de la más nueva a la más vieja. */
export function fetchNotifications(cursor: string | null) {
  const query = cursor
    ? `?limit=${NOTIFICATIONS_PAGE_SIZE}&cursor=${encodeURIComponent(cursor)}`
    : `?limit=${NOTIFICATIONS_PAGE_SIZE}`;
  return apiRequest(`${NOTIFICACIONES_PATHS.list}${query}`, {
    schema: notificationListResponseSchema,
  });
}

/** Punto rojo de la campana de S1: `GET /v1/me/notifications/unread-count`. */
export const fetchUnreadCount = () =>
  apiRequest(NOTIFICACIONES_PATHS.unreadCount, { schema: unreadCountResponseSchema });

/**
 * `POST /v1/me/notifications/read` con `{ ids }` (al tocar una) o `{ all: true }`. Es idempotente:
 * no lleva `Idempotency-Key`. Responde cuántas quedan sin leer.
 */
export const markNotificationsRead = (request: NotificationsRead) =>
  apiRequest(NOTIFICACIONES_PATHS.read, {
    method: 'POST',
    body: request,
    schema: unreadCountResponseSchema,
    demo: () => demoMarkRead(request, new Date()),
  });
