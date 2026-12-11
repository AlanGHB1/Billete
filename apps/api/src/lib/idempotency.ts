import { idempotencyKeys, type Database } from '@billete/db';
import { AppError, IDEMPOTENCY_KEY_HEADER, idempotencyKeySchema } from '@billete/shared';
import { and, eq, lt } from 'drizzle-orm';
import { createHash } from 'node:crypto';

/**
 * Header `Idempotency-Key` (CLAUDE.md §4): los endpoints que mueven dinero o crean cosas lo
 * exigen. La primera vez se ejecuta y se guarda la respuesta; si la app reintenta con la misma
 * clave (se cortó la conexión, tocó dos veces), recibe **la misma respuesta** sin repetir nada.
 *
 * - Misma clave con otro cuerpo → `IDEMPOTENCY_KEY_MISMATCH`.
 * - Misma clave mientras la primera sigue en curso → `IDEMPOTENCY_KEY_IN_PROGRESS`.
 * - Si la operación falla con un error, no se guarda nada: se puede reintentar con la misma clave.
 * - Las claves valen 24 h.
 */

const TTL_MS = 24 * 60 * 60 * 1000;

export interface StoredResponse<T> {
  status: number;
  body: T;
  /** `true` si es la respuesta guardada de un intento anterior. */
  replayed: boolean;
}

/** Lee y valida el header. Sin él (o con un formato raro) responde `IDEMPOTENCY_KEY_REQUIRED`. */
export function readIdempotencyKey(headers: Headers): string {
  const parsed = idempotencyKeySchema.safeParse(headers.get(IDEMPOTENCY_KEY_HEADER));
  if (!parsed.success) throw new AppError('IDEMPOTENCY_KEY_REQUIRED');
  return parsed.data;
}

function hashRequest(request: unknown): string {
  return createHash('sha256').update(JSON.stringify(request)).digest('hex');
}

/**
 * Ejecuta `run` una sola vez por (persona, scope, clave), **dentro de la misma transacción** que
 * guarda la respuesta: o queda todo (el cambio y la respuesta) o no queda nada.
 */
export async function runIdempotent<T>(
  db: Database,
  input: { userId: string; scope: string; key: string; request: unknown },
  run: (tx: Database) => Promise<{ status: number; body: T }>,
): Promise<StoredResponse<T>> {
  const requestHash = hashRequest(input.request);
  const now = new Date();
  const match = and(
    eq(idempotencyKeys.userId, input.userId),
    eq(idempotencyKeys.scope, input.scope),
    eq(idempotencyKeys.key, input.key),
  );

  return db.transaction(async (tx) => {
    // Una clave vencida se puede volver a usar.
    await tx.delete(idempotencyKeys).where(and(match, lt(idempotencyKeys.expiresAt, now)));

    const [claimed] = await tx
      .insert(idempotencyKeys)
      .values({
        userId: input.userId,
        scope: input.scope,
        key: input.key,
        requestHash,
        expiresAt: new Date(now.getTime() + TTL_MS),
      })
      .onConflictDoNothing()
      .returning({ id: idempotencyKeys.id });

    if (!claimed) {
      const [existing] = await tx.select().from(idempotencyKeys).where(match);
      if (!existing) throw new AppError('IDEMPOTENCY_KEY_IN_PROGRESS');
      if (existing.requestHash !== requestHash) throw new AppError('IDEMPOTENCY_KEY_MISMATCH');
      if (!existing.completedAt || existing.responseStatus === null) {
        throw new AppError('IDEMPOTENCY_KEY_IN_PROGRESS');
      }
      return {
        status: existing.responseStatus,
        body: existing.responseBody as T,
        replayed: true,
      };
    }

    const result = await run(tx);
    await tx
      .update(idempotencyKeys)
      .set({
        responseStatus: result.status,
        responseBody: result.body,
        completedAt: new Date(),
      })
      .where(eq(idempotencyKeys.id, claimed.id));
    return { ...result, replayed: false };
  });
}
