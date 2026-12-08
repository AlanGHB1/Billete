import type { RequestIdVariables } from 'hono/request-id';
import type { Logger } from './lib/logger';

/** Lo que cada petición lleva en el contexto de Hono (`c.get(...)`). */
export interface AppEnv {
  Variables: RequestIdVariables & {
    /** Logger hijo con el `requestId` ya puesto. */
    logger: Logger;
  };
}
