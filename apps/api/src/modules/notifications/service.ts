import type { Database } from '@billete/db';
import {
  notificationCategoryOf,
  notificationTitleKey,
  type DeviceRegister,
  type DeviceRemoveResponse,
  type DeviceResponse,
  type Notification,
  type NotificationListResponse,
  type NotificationParams,
  type NotificationSettings,
  type NotificationsRead,
  type NotificationType,
  type UnreadCountResponse,
} from '@billete/shared';
import { z } from 'zod';
import { decodeCursor, paginate } from '../../lib/cursor';
import type { Logger } from '../../lib/logger';
import { writeOutboxEvent } from '../../lib/outbox';
import type { PushSender } from '../../providers/push';
import * as repo from './repository';

/**
 * Notificaciones (fase 8): la lista de S8 con «Nuevos» y «Antes», el punto rojo de la campana
 * (S1), los interruptores de S6g, los tokens push y `notify`, que usan los demás módulos para
 * avisar de algo.
 *
 * Regla (decisiones.md, 2026-12-12): **los interruptores de S6g solo deciden el push.** La fila de
 * la lista se guarda siempre, porque S8 es el historial de lo que pasó con tus videos y tu
 * dinero. `replies` (respuestas a lo que la persona pidió) no tiene interruptor.
 */

/** Lo que trae la base si la persona nunca tocó S6g (los valores por defecto del mapa). */
export const DEFAULT_SETTINGS: NotificationSettings = {
  money: true,
  videos: true,
  newJobs: true,
  news: false,
};

const cursorSchema = z.object({ createdAt: z.iso.datetime(), id: z.uuid() });

function toItem(row: repo.NotificationRow): Notification {
  return {
    id: row.id,
    type: row.type,
    category: row.category,
    titleKey: row.titleKey,
    params: row.bodyParams,
    deepLink: row.deepLink,
    isNew: row.readAt === null,
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

// ── Lista, leídas y contador ───────────────────────────────────────────────

export async function listNotifications(
  db: Database,
  input: { userId: string; cursor?: string; limit: number },
): Promise<NotificationListResponse> {
  const position = input.cursor ? decodeCursor(input.cursor, cursorSchema) : undefined;
  const rows = await repo.listForUser(db, {
    userId: input.userId,
    before: position ? { createdAt: new Date(position.createdAt), id: position.id } : undefined,
    limit: input.limit + 1,
  });
  return paginate(rows, input.limit, toItem, (row) => ({
    createdAt: row.createdAt.toISOString(),
    id: row.id,
  }));
}

export async function unreadCount(db: Database, userId: string): Promise<UnreadCountResponse> {
  return { unreadCount: await repo.countUnread(db, userId) };
}

export async function markRead(
  db: Database,
  input: { userId: string; request: NotificationsRead },
  now: Date,
): Promise<UnreadCountResponse> {
  await repo.markRead(db, {
    userId: input.userId,
    ids: 'ids' in input.request ? input.request.ids : undefined,
    at: now,
  });
  return unreadCount(db, input.userId);
}

// ── Ajustes (S6g) ──────────────────────────────────────────────────────────

export async function getSettings(db: Database, userId: string): Promise<NotificationSettings> {
  return (await repo.findPrefs(db, userId)) ?? DEFAULT_SETTINGS;
}

export async function putSettings(
  db: Database,
  userId: string,
  settings: NotificationSettings,
): Promise<NotificationSettings> {
  await repo.upsertPrefs(db, userId, settings);
  return getSettings(db, userId);
}

// ── Teléfonos ──────────────────────────────────────────────────────────────

export async function registerDevice(
  db: Database,
  userId: string,
  input: DeviceRegister,
  now: Date,
): Promise<DeviceResponse> {
  const row = await repo.upsertDevice(db, { userId, ...input, at: now });
  return { id: row.id, platform: row.platform, lastSeenAt: row.lastSeenAt.toISOString() };
}

export async function removeDevice(
  db: Database,
  userId: string,
  expoPushToken: string,
): Promise<DeviceRemoveResponse> {
  return { removed: await repo.deleteDevice(db, { userId, expoPushToken }) };
}

// ── Avisar (lo usan los demás módulos) ─────────────────────────────────────

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  params?: NotificationParams;
  deepLink?: string | null;
}

/**
 * Guarda la notificación y su evento del outbox (para el job `notifications.send` cuando exista
 * el worker). Va **dentro** de la transacción del cambio que la causa: o se guardan los dos o
 * ninguno. El push se manda después de confirmar, con `deliverPush`.
 */
export async function createNotification(
  tx: Database,
  input: NotifyInput,
  now: Date,
): Promise<repo.NotificationRow> {
  const row = await repo.insertNotification(tx, {
    userId: input.userId,
    category: notificationCategoryOf(input.type),
    type: input.type,
    titleKey: notificationTitleKey(input.type),
    params: input.params ?? {},
    deepLink: input.deepLink ?? null,
    at: now,
  });
  await writeOutboxEvent(tx, 'notification.created', {
    notificationId: row.id,
    userId: row.userId,
  });
  return row;
}

/** ¿Este aviso va también por push? Depende del interruptor de su categoría (S6g). */
export function pushAllowed(
  category: repo.NotificationRow['category'],
  settings: NotificationSettings,
): boolean {
  switch (category) {
    case 'money':
      return settings.money;
    case 'videos':
      return settings.videos;
    case 'new_jobs':
      return settings.newJobs;
    case 'news':
      return settings.news;
    case 'replies':
      return true;
  }
}

/**
 * Manda el push de una notificación ya guardada a todos los teléfonos de la persona, si su
 * interruptor está encendido. Sin worker todavía (como los retiros), se llama justo después de
 * confirmar la transacción. Si el proveedor falla, la notificación sigue en S8: no se pierde.
 */
export async function deliverPush(
  db: Database,
  deps: { push: PushSender; logger: Pick<Logger, 'warn'> },
  row: repo.NotificationRow,
): Promise<number> {
  try {
    const settings = await getSettings(db, row.userId);
    if (!pushAllowed(row.category, settings)) return 0;
    const tokens = await repo.listDeviceTokens(db, row.userId);
    if (tokens.length === 0) return 0;
    await deps.push.send(
      tokens.map((device) => ({
        to: device.expoPushToken,
        titleKey: row.titleKey,
        params: row.bodyParams,
        deepLink: row.deepLink,
      })),
    );
    return tokens.length;
  } catch (error) {
    // El push es un extra: la notificación ya está guardada y la petición no debe fallar por él.
    deps.logger.warn({ err: error, notificationId: row.id }, 'no se pudo mandar el push');
    return 0;
  }
}
