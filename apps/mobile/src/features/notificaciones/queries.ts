import type {
  NotificationListResponse,
  NotificationsRead,
  UnreadCountResponse,
} from '@billete/shared';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useSessionStatus } from '../auth';
import { fetchNotifications, fetchUnreadCount, markNotificationsRead } from './api';

/** Claves de caché de Notificaciones (CLAUDE.md §4: centralizadas por funcionalidad). */
export const notificacionesKeys = {
  all: ['notificaciones'] as const,
  list: () => [...notificacionesKeys.all, 'list'] as const,
  unreadCount: () => [...notificacionesKeys.all, 'unread-count'] as const,
};

type ListCache = InfiniteData<NotificationListResponse, string | null>;

/** S8, por páginas («Ver más notificaciones»). */
export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: notificacionesKeys.list(),
    queryFn: ({ pageParam }) => fetchNotifications(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });

/** Cuántas hay sin leer (el punto rojo de la campana de S1). Sin sesión no se pide. */
export function useUnreadCount() {
  const status = useSessionStatus();
  return useQuery({
    queryKey: notificacionesKeys.unreadCount(),
    queryFn: fetchUnreadCount,
    enabled: status === 'signedIn',
    // Sin notificaciones push todavía, el punto de la campana es el único aviso: se mira cada minuto.
    refetchInterval: 60_000,
  });
}

/** Marca como leídas en la caché: todas o las de `ids` (solo las que estaban sin leer). */
function markInCache(cache: ListCache, request: NotificationsRead, readAt: string): ListCache {
  const ids = 'ids' in request ? new Set(request.ids) : null;
  return {
    ...cache,
    pages: cache.pages.map((page) => ({
      ...page,
      items: page.items.map((item) =>
        item.readAt !== null || (ids && !ids.has(item.id))
          ? item
          : { ...item, isNew: false, readAt },
      ),
    })),
  };
}

/** Cuántas de `ids` estaban sin leer en la caché (sin lista, se cuentan todas las pedidas). */
function countUnread(cache: ListCache | undefined, ids: Set<string>): number {
  if (!cache) return ids.size;
  return cache.pages
    .flatMap((page) => page.items)
    .filter((item) => ids.has(item.id) && item.readAt === null).length;
}

/**
 * Marcar como leídas, con actualización optimista (CLAUDE.md §4: se permite porque no es dinero).
 * Si la API falla, la lista y el contador vuelven a como estaban. El contador final es el que
 * responde la API.
 */
export function useMarkNotificationsRead() {
  const client = useQueryClient();
  const listKey = notificacionesKeys.list();
  const countKey = notificacionesKeys.unreadCount();
  return useMutation({
    mutationFn: markNotificationsRead,
    onMutate: async (request: NotificationsRead) => {
      await Promise.all([
        client.cancelQueries({ queryKey: listKey }),
        client.cancelQueries({ queryKey: countKey }),
      ]);
      const previousList = client.getQueryData<ListCache>(listKey);
      const previousCount = client.getQueryData<UnreadCountResponse>(countKey);
      if (previousList) {
        client.setQueryData(listKey, markInCache(previousList, request, new Date().toISOString()));
      }
      if (previousCount) {
        const marked =
          'ids' in request
            ? countUnread(previousList, new Set(request.ids))
            : previousCount.unreadCount;
        client.setQueryData(countKey, {
          unreadCount: Math.max(0, previousCount.unreadCount - marked),
        });
      }
      return { previousList, previousCount };
    },
    onError: (_error, _request, context) => {
      if (context?.previousList) client.setQueryData(listKey, context.previousList);
      if (context?.previousCount) client.setQueryData(countKey, context.previousCount);
    },
    onSuccess: (count) => client.setQueryData(countKey, count),
  });
}
