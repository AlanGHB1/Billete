import { idempotencyKeys, type Database } from '@billete/db';
import { AppError, IDEMPOTENCY_KEY_HEADER, idempotencyKeySchema } from '@billete/shared';
import { and, eq, lte } from 'drizzle-orm';
import { createHash } from 'node:crypto';

/**
 * Header `Idempotency-Key` (CLAUDE.md §4): los endpoints que mueven dinero o crean cosas lo
 * exigen. La primera vez se ejecuta y se guarda la respuesta; si la app reintenta con la misma
 * clave (se cortó la conexión, tocó dos veces), recibe **la misma respuesta** sin repetir nada.
 *
 * Es la **única base** de la API, sobre la tabla `idempotency_keys`. Se usa de dos formas:
 * - `runIdempotent`: la operación, la clave y la respuesta van **en la misma transacción**
 *   (retiros, cuentas para cobrar). O queda todo o no queda nada.
 * - `middleware/idempotency.ts`: para rutas cuyo servicio abre su propia transacción (Trabajos,
 *   videos). Reserva la clave, deja correr la ruta y guarda la respuesta 2xx; si falla, la suelta.
 *
 * Reglas comunes:
 * - Sin la clave, o con un formato raro → `IDEMPOTENCY_KEY_REQUIRED`.
 * - Misma clave con otro cuerpo → `IDEMPOTENCY_KEY_MISMATCH`.
 * - Misma clave mientras la primera sigue en curso → `IDEMPOTENCY_KEY_IN_PROGRESS`.
 * - Si la operación falla con un error, no se guarda nada: se puede reintentar con la misma clave.
 * - Las claves valen 24 h. Cada persona y cada ruta (`scope`) tienen las suyas.
 */

export const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;
/** Header que marca una respuesta repetida. */
export const IDEMPOTENT_REPLAYED_HEADER = 'Idempotent-Replayed';

export interface StoredResponse<T> {
  status: number;
  body: T;
  /** `true` si es la respuesta guardada de un intento anterior. */
  replayed: boolean;
}

export interface IdempotencyScope {
  userId: string;
  /** Qué operación: `"POST /v1/payouts"`. La misma clave en otra ruta es otra clave. */
  scope: string;
  key: string;
}

/** Lee y valida el header. Sin él (o con un formato raro) responde `IDEMPOTENCY_KEY_REQUIRED`. */
export function readIdempotencyKey(headers: Headers): string {
  const parsed = idempotencyKeySchema.safeParse(headers.get(IDEMPOTENCY_KEY_HEADER)?.trim());
  if (!parsed.success) throw new AppError('IDEMPOTENCY_KEY_REQUIRED');
  return parsed.data;
}

/** Huella del cuerpo: un texto tal cual llegó, o cualquier valor ya leído (en JSON). */
export function hashRequest(request: unknown): string {
  const text = typeof request === 'string' ? request : JSON.stringify(request);
  return createHash('sha256').update(text).digest('hex');
}

export type ClaimResult<T> =
  { kind: 'claimed'; id: string } | { kind: 'replay'; response: StoredResponse<T> };

/**
 * Reserva la clave. Si ya estaba, devuelve la respuesta guardada (o lanza `MISMATCH` /
 * `IN_PROGRESS`). Una clave vencida se borra y se vuelve a usar. Si `db` es una transacción, la
 * reserva se deshace con ella.
 */
export async function claimIdempotencyKey<T>(
  db: Database,
  input: IdempotencyScope & { requestHash: string },
  now: Date = new Date(),
): Promise<ClaimResult<T>> {
  const sameKey = and(
    eq(idempotencyKeys.userId, input.userId),
    eq(idempotencyKeys.scope, input.scope),
    eq(idempotencyKeys.key, input.key),
  );
  await db.delete(idempotencyKeys).where(and(sameKey, lte(idempotencyKeys.expiresAt, now)));

  const [claimed] = await db
    .insert(idempotencyKeys)
    .values({
      userId: input.userId,
      scope: input.scope,
      key: input.key,
      requestHash: input.requestHash,
      expiresAt: new Date(now.getTime() + IDEMPOTENCY_TTL_MS),
    })
    .onConflictDoNothing()
    .returning({ id: idempotencyKeys.id });
  if (claimed) return { kind: 'claimed', id: claimed.id };

  const [existing] = await db.select().from(idempotencyKeys).where(sameKey);
  if (!existing) throw new AppError('IDEMPOTENCY_KEY_IN_PROGRESS');
  if (existing.requestHash !== input.requestHash) throw new AppError('IDEMPOTENCY_KEY_MISMATCH');
  if (!existing.completedAt || existing.responseStatus === null) {
    throw new AppError('IDEMPOTENCY_KEY_IN_PROGRESS');
  }
  return {
    kind: 'replay',
    response: { status: existing.responseStatus, body: existing.responseBody as T, replayed: true },
  };
}

/** Guarda la respuesta de una clave reservada: desde ahora, los reintentos la reciben igual. */
export async function completeIdempotencyKey(
  db: Database,
  id: string,
  response: { status: number; body: unknown },
): Promise<void> {
  await db
    .update(idempotencyKeys)
    .set({ responseStatus: response.status, responseBody: response.body, completedAt: new Date() })
    .where(eq(idempotencyKeys.id, id));
}

/** Suelta una clave reservada (la operación falló): se puede reintentar con la misma. */
export async function releaseIdempotencyKey(db: Database, id: string): Promise<void> {
  await db.delete(idempotencyKeys).where(eq(idempotencyKeys.id, id));
}

/**
 * Ejecuta `run` una sola vez por (persona, scope, clave), **dentro de la misma transacción** que
 * guarda la respuesta: o queda todo (el cambio y la respuesta) o no queda nada.
 */
export async function runIdempotent<T>(
  db: Database,
  input: IdempotencyScope & { request: unknown },
  run: (tx: Database) => Promise<{ status: number; body: T }>,
): Promise<StoredResponse<T>> {
  const requestHash = hashRequest(input.request);
  return db.transaction(async (tx) => {
    const claim = await claimIdempotencyKey<T>(tx, { ...input, requestHash });
    if (claim.kind === 'replay') return claim.response;
    const result = await run(tx);
    await completeIdempotencyKey(tx, claim.id, result);
    return { ...result, replayed: false };
  });
}
