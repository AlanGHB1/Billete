import { createHash } from 'node:crypto';
import { idempotencyKeys, type Database } from '@billete/db';
import { AppError } from '@billete/shared';
import { and, eq, lte } from 'drizzle-orm';
import { createMiddleware } from 'hono/factory';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppEnv } from '../types';

export const IDEMPOTENCY_HEADER = 'Idempotency-Key';

/** Cuánto se guarda una respuesta para repetirla si la app reintenta. */
const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_KEY_LENGTH = 255;

/**
 * Header `Idempotency-Key` (CLAUDE.md §4) para los endpoints que crean cosas o mueven dinero.
 * Va **después** de `requireSession`.
 *
 * - Sin la clave: `IDEMPOTENCY_KEY_REQUIRED`.
 * - Misma clave y mismo cuerpo, ya respondida: devuelve la misma respuesta (con
 *   `Idempotent-Replayed: true`) sin volver a ejecutar nada.
 * - Misma clave con otro cuerpo: `IDEMPOTENCY_KEY_MISMATCH`.
 * - Misma clave todavía en curso: `CONFLICT`.
 * - Solo se guardan las respuestas 2xx. Si falla, la clave se libera y se puede reintentar.
 */
export function idempotency(db: Database) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get('user');
    if (!user) throw new AppError('UNAUTHORIZED');
    const key = c.req.header(IDEMPOTENCY_HEADER)?.trim();
    if (!key || key.length > MAX_KEY_LENGTH) throw new AppError('IDEMPOTENCY_KEY_REQUIRED');

    const scope = `${c.req.method} ${c.req.path}`;
    const requestHash = createHash('sha256')
      .update(await c.req.text())
      .digest('hex');
    const now = new Date();
    const sameKey = and(
      eq(idempotencyKeys.userId, user.id),
      eq(idempotencyKeys.scope, scope),
      eq(idempotencyKeys.key, key),
    );

    await db.delete(idempotencyKeys).where(and(sameKey, lte(idempotencyKeys.expiresAt, now)));
    const [created] = await db
      .insert(idempotencyKeys)
      .values({
        userId: user.id,
        scope,
        key,
        requestHash,
        expiresAt: new Date(now.getTime() + TTL_MS),
      })
      .onConflictDoNothing()
      .returning({ id: idempotencyKeys.id });

    if (!created) {
      const [existing] = await db
        .select({
          requestHash: idempotencyKeys.requestHash,
          responseStatus: idempotencyKeys.responseStatus,
          responseBody: idempotencyKeys.responseBody,
          completedAt: idempotencyKeys.completedAt,
        })
        .from(idempotencyKeys)
        .where(sameKey);
      if (existing && existing.requestHash !== requestHash) {
        throw new AppError('IDEMPOTENCY_KEY_MISMATCH');
      }
      if (!existing?.completedAt || existing.responseStatus === null) {
        throw new AppError('CONFLICT', 'La misma petición sigue en curso');
      }
      c.header('Idempotent-Replayed', 'true');
      return c.json(existing.responseBody, existing.responseStatus as ContentfulStatusCode);
    }

    await next();

    if (c.res.status >= 200 && c.res.status < 300) {
      const body: unknown = await c.res.clone().json();
      await db
        .update(idempotencyKeys)
        .set({ responseStatus: c.res.status, responseBody: body, completedAt: new Date() })
        .where(eq(idempotencyKeys.id, created.id));
    } else {
      await db.delete(idempotencyKeys).where(eq(idempotencyKeys.id, created.id));
    }
    return c.res;
  });
}
