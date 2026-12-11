import type { Auth } from '@billete/auth';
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
import { campaignRoutes, meCampaignRoutes } from './modules/campaigns/routes';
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
 * Arma la app de Hono: middlewares globales y módulos. Sin efectos al importarla (no escucha
 * ningún puerto): `index.ts` la sirve y los tests la llaman con `app.request()`.
 */
export function createApp({ logger, db, auth }: AppDeps) {
  // Rutas públicas de la API (CLAUDE.md §11). Cada fase monta aquí sus módulos:
  // .route('/campaigns', campaignRoutes), .route('/me', meRoutes)…
  const v1 = new Hono<AppEnv>();
  if (auth) v1.use(sessionMiddleware(auth));
  if (db) {
    v1.route('/countries', countryRoutes(db));
    v1.route('/campaigns', campaignRoutes(db));
    v1.route('/me', meCampaignRoutes(db));
  }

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
    )
    .route('/health', healthRoutes(db))
    .route('/v1', v1);
  if (auth) app.route('/api/auth', authRoutes(auth));

  app.onError(errorHandler(logger));
  app.notFound(notFoundHandler);
  return app;
}

export type App = ReturnType<typeof createApp>;
