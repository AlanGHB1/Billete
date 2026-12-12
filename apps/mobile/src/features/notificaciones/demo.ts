import {
  notificationListResponseSchema,
  unreadCountResponseSchema,
  type NotificationListResponse,
  type NotificationsRead,
  type UnreadCountResponse,
} from '@billete/shared';
import type { z } from 'zod';
import { ApiError } from '../../lib/api';
import { readDemo, setDemoResponse } from '../../lib/demo';

/**
 * **Simulación de la API en modo demo** (sin `EXPO_PUBLIC_API_URL`). No es lógica de la app:
 * imita `markRead` de `apps/api/src/modules/notifications/service.ts` para que, en Expo Go, tocar
 * una notificación la pase a «Antes» y baje el punto rojo de la campana. Los GET salen de la foto
 * (`src/lib/demo/snapshot.json`); lo que cambia se guarda con `setDemoResponse` (en memoria).
 */

export const NOTIFICACIONES_PATHS = {
  list: '/v1/me/notifications',
  unreadCount: '/v1/me/notifications/unread-count',
  read: '/v1/me/notifications/read',
} as const;

function read<T>(path: string, schema: z.ZodType<T>): T {
  const body = readDemo(path, { guest: false });
  if (body === undefined) throw new ApiError('NOT_FOUND', 404);
  return schema.parse(body);
}

/**
 * `POST /v1/me/notifications/read`: como la API, marca con la hora de ahora las que estaban sin
 * leer (todas o las de `ids`) y responde cuántas quedan. Las ya leídas no cambian.
 */
export function demoMarkRead(request: NotificationsRead, now: Date): UnreadCountResponse {
  const list: NotificationListResponse = read(
    NOTIFICACIONES_PATHS.list,
    notificationListResponseSchema,
  );
  const before = read(NOTIFICACIONES_PATHS.unreadCount, unreadCountResponseSchema).unreadCount;
  const ids = 'ids' in request ? new Set(request.ids) : null;
  const readAt = now.toISOString();

  let changed = 0;
  const items = list.items.map((item) => {
    if (item.readAt !== null || (ids && !ids.has(item.id))) return item;
    changed += 1;
    return { ...item, isNew: false, readAt };
  });
  setDemoResponse(NOTIFICACIONES_PATHS.list, { ...list, items });

  // La foto solo guarda la primera página: si son todas, cero; si no, las que se marcaron.
  const unreadCount = ids ? Math.max(0, before - changed) : 0;
  const response = { unreadCount };
  setDemoResponse(NOTIFICACIONES_PATHS.unreadCount, response);
  return response;
}
