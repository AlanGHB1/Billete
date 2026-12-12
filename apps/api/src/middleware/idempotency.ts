import type { Database } from '@billete/db';
import { AppError } from '@billete/shared';
import { createMiddleware } from 'hono/factory';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  IDEMPOTENT_REPLAYED_HEADER,
  claimIdempotencyKey,
  completeIdempotencyKey,
  hashRequest,
  readIdempotencyKey,
  releaseIdempotencyKey,
} from '../lib/idempotency';
import type { AppEnv } from '../types';

/**
 * Header `Idempotency-Key` como middleware, para las rutas cuyo servicio abre **su propia**
 * transacción (tomar un trabajo, pedir acceso, subir un video). Va **después** de
 * `requireSession`. Usa la misma base que `runIdempotent` (`lib/idempotency.ts`), con las mismas
 * reglas y errores; la diferencia es que la clave se reserva **antes** de la ruta y la respuesta
 * se guarda **después**, en otra escritura:
 *
 * - Respuesta 2xx: se guarda y los reintentos la reciben igual (`Idempotent-Replayed: true`).
 * - Error: la clave se suelta y se puede reintentar.
 *
 * Para lo que mueve dinero se usa `runIdempotent`, que guarda todo en una sola transacción.
 */
export function idempotency(db: Database) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const user = c.get('user');
    if (!user) throw new AppError('UNAUTHORIZED');
    const key = readIdempotencyKey(c.req.raw.headers);

    const claim = await claimIdempotencyKey(db, {
      userId: user.id,
      scope: `${c.req.method} ${c.req.path}`,
      key,
      requestHash: hashRequest(await c.req.text()),
    });
    if (claim.kind === 'replay') {
      c.header(IDEMPOTENT_REPLAYED_HEADER, 'true');
      return c.json(claim.response.body, claim.response.status as ContentfulStatusCode);
    }

    await next();

    if (c.res.status >= 200 && c.res.status < 300) {
      const body: unknown = await c.res.clone().json();
      await completeIdempotencyKey(db, claim.id, { status: c.res.status, body });
    } else {
      await releaseIdempotencyKey(db, claim.id);
    }
    return c.res;
  });
}
