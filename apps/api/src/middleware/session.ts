import type { Auth } from '@billete/auth';
import { AppError } from '@billete/shared';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../types';

/**
 * Lee la sesión del `Authorization: Bearer <token>` (CLAUDE.md §7) y la deja en el contexto.
 * No corta nada: las rutas que necesitan cuenta usan `requireSession`.
 */
export function sessionMiddleware(auth: Auth) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const data = await auth.api.getSession({ headers: c.req.raw.headers });
    c.set('user', data?.user ?? null);
    c.set('session', data?.session ?? null);
    await next();
  });
}

/** Para rutas que piden cuenta: sin sesión responde `UNAUTHORIZED`. */
export const requireSession = createMiddleware<AppEnv>(async (c, next) => {
  if (!c.get('user')) throw new AppError('UNAUTHORIZED');
  await next();
});
