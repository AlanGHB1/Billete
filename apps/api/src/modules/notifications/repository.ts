import { devices, notificationPrefs, notifications, type Database } from '@billete/db';
import type { DevicePlatform, NotificationCategory, NotificationParams } from '@billete/shared';
import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

/**
 * Acceso a datos de las notificaciones (único lugar con sus queries). Reciben la base o una
 * transacción abierta por el servicio: `Database` acepta las dos.
 */

export type NotificationRow = typeof notifications.$inferSelect;

/**
 * Fecha en milisegundos: el cursor viaja como fecha de JavaScript (ms) y Postgres guarda
 * microsegundos. Ordenar y comparar con la misma precisión evita saltarse filas entre páginas.
 */
const createdMs = sql`date_trunc('milliseconds', ${notifications.createdAt})`;

/** S8: de la más nueva a la más vieja, desde la posición del cursor. */
export function listForUser(
  db: Database,
  input: { userId: string; before?: { createdAt: Date; id: string }; limit: number },
) {
  return db
    .select()
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, input.userId),
        input.before
          ? sql`(${createdMs}, ${notifications.id}) < (${input.before.createdAt.toISOString()}::timestamptz, ${input.before.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(sql`${createdMs} desc`, desc(notifications.id))
    .limit(input.limit);
}

export async function countUnread(db: Database, userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row?.total ?? 0;
}

/** Marca como leídas las de la persona (todas o solo `ids`). Las ajenas no se tocan. */
export async function markRead(
  db: Database,
  input: { userId: string; ids?: readonly string[]; at: Date },
): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: input.at })
    .where(
      and(
        eq(notifications.userId, input.userId),
        isNull(notifications.readAt),
        input.ids ? inArray(notifications.id, [...input.ids]) : undefined,
      ),
    );
}

export async function insertNotification(
  db: Database,
  input: {
    userId: string;
    category: NotificationCategory;
    type: string;
    titleKey: string;
    params: NotificationParams;
    deepLink: string | null;
    at: Date;
  },
): Promise<NotificationRow> {
  const [row] = await db
    .insert(notifications)
    .values({
      userId: input.userId,
      category: input.category,
      type: input.type,
      titleKey: input.titleKey,
      bodyParams: input.params,
      deepLink: input.deepLink,
      createdAt: input.at,
      updatedAt: input.at,
    })
    .returning();
  if (!row) throw new Error('notificaciones: no se pudo guardar');
  return row;
}

// ── Ajustes (S6g) ──────────────────────────────────────────────────────────

export async function findPrefs(db: Database, userId: string) {
  const [row] = await db
    .select({
      money: notificationPrefs.money,
      videos: notificationPrefs.videos,
      newJobs: notificationPrefs.newJobs,
      news: notificationPrefs.news,
    })
    .from(notificationPrefs)
    .where(eq(notificationPrefs.userId, userId));
  return row;
}

export async function upsertPrefs(
  db: Database,
  userId: string,
  prefs: { money: boolean; videos: boolean; newJobs: boolean; news: boolean },
): Promise<void> {
  await db
    .insert(notificationPrefs)
    .values({ userId, ...prefs })
    .onConflictDoUpdate({ target: notificationPrefs.userId, set: { ...prefs } });
}

// ── Teléfonos (tokens push) ────────────────────────────────────────────────

/**
 * Guarda el token del teléfono. Si ya existía (otra persona entró en ese teléfono), pasa a quien
 * lo registra ahora: un teléfono solo recibe las notificaciones de la cuenta abierta.
 */
export async function upsertDevice(
  db: Database,
  input: { userId: string; expoPushToken: string; platform: DevicePlatform; at: Date },
) {
  const [row] = await db
    .insert(devices)
    .values({
      userId: input.userId,
      expoPushToken: input.expoPushToken,
      platform: input.platform,
      lastSeenAt: input.at,
    })
    .onConflictDoUpdate({
      target: devices.expoPushToken,
      set: { userId: input.userId, platform: input.platform, lastSeenAt: input.at },
    })
    .returning({ id: devices.id, platform: devices.platform, lastSeenAt: devices.lastSeenAt });
  if (!row) throw new Error('notificaciones: no se pudo guardar el teléfono');
  return row;
}

export async function deleteDevice(
  db: Database,
  input: { userId: string; expoPushToken: string },
): Promise<boolean> {
  const rows = await db
    .delete(devices)
    .where(and(eq(devices.userId, input.userId), eq(devices.expoPushToken, input.expoPushToken)))
    .returning({ id: devices.id });
  return rows.length > 0;
}

export function listDeviceTokens(db: Database, userId: string) {
  return db
    .select({ expoPushToken: devices.expoPushToken })
    .from(devices)
    .where(eq(devices.userId, userId));
}
