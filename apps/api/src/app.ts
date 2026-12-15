import { AUTH_BASE_PATH, type Auth } from '@billete/auth';
import type { Database } from '@billete/db';
import { AppError } from '@billete/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { requestId } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { Logger } from './lib/logger';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { sessionMiddleware } from './middleware/session';
import { authRoutes } from './modules/auth/routes';
import { countryRoutes } from './modules/countries/routes';
import { healthRoutes } from './modules/health/routes';
import type { AppEnv } from './types';

/** Tamaño máximo de un cuerpo JSON. Los archivos van directo a Storage con URL firmada. */
const MAX_BODY_BYTES = 1024 * 1024;

export interface AppDeps {
  logger: Logger;
  /** Base de datos. Sin ella (algunos tests) solo responden `/health` y los errores. */
  db?: Database;
  /** Login (Better Auth). Va junto con `db`. */
  auth?: Auth;
}

/**
 * Rutas públicas de la API (CLAUDE.md §11). Van **encadenadas** para que su tipo llegue al
 * cliente tipado (`hono/client`) de la app y el panel. Cada fase suma aquí sus módulos:
 * .route('/campaigns', campaignRoutes(db)), .route('/me', meRoutes(db))…
 */
function v1Routes(db: Database, auth: Auth) {
  return new Hono<AppEnv>().use(sessionMiddleware(auth)).route('/countries', countryRoutes(db));
}

/** La API con base de datos y login: `/health` y `/v1`. Su tipo es `AppType`. */
function apiRoutes(db: Database, auth: Auth) {
  return new Hono<AppEnv>().route('/health', healthRoutes(db)).route('/v1', v1Routes(db, auth));
}

/**
 * Arma la app de Hono: middlewares globales y módulos. Sin efectos al importarla (no escucha
 * ningún puerto): `index.ts` la sirve y los tests la llaman con `app.request()`.
 */
export function createApp({ logger, db, auth }: AppDeps) {
  const app = new Hono<AppEnv>()
    .use(requestId({ limitLength: 64 }))
    .use(requestLogger(logger))
    .use(secureHeaders())
    .use(
      bodyLimit({
        maxSize: MAX_BODY_BYTES,
        onError: (c) => {
          const error = new AppError('PAYLOAD_TOO_LARGE');
          return c.json(error.toResponse(), error.httpStatus as ContentfulStatusCode);
        },
      }),
    );
  if (db && auth) {
    app.route('/', apiRoutes(db, auth));
    app.route(AUTH_BASE_PATH, authRoutes(auth));
  } else {
    app.route('/health', healthRoutes(db));
  }

  app.onError(errorHandler(logger));
  app.notFound(notFoundHandler);
  return app;
}

/** Tipo de la API para `hono/client` (lo exporta `app-type.ts`). */
export type App = ReturnType<typeof apiRoutes>;
