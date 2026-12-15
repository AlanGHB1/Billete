import type { Auth } from '@billete/auth';
import type { RequestIdVariables } from 'hono/request-id';
import type { Logger } from './lib/logger';

type SessionData = NonNullable<Awaited<ReturnType<Auth['api']['getSession']>>>;

/** Lo que cada petición lleva en el contexto de Hono (`c.get(...)`). */
export interface AppEnv {
  Variables: RequestIdVariables & {
    /** Logger hijo con el `requestId` ya puesto. */
    logger: Logger;
    /** Quien hace la petición, si mandó un `Authorization: Bearer` válido. Si no, `null`. */
    user: SessionData['user'] | null;
    session: SessionData['session'] | null;
  };
}
