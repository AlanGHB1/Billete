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
import { campaignRoutes, meCampaignRoutes } from './modules/campaigns/routes';
import { countryRoutes } from './modules/countries/routes';
import { healthRoutes } from './modules/health/routes';
import { kycRoutes } from './modules/kyc/routes';
import { notificationRoutes } from './modules/notifications/routes';
import { payoutAccountRoutes } from './modules/payout-accounts/routes';
import { payoutRoutes, payoutWebhookRoutes } from './modules/payouts/routes';
import { campaignChatRoutes, conversationRoutes } from './modules/support/routes';
import { profileRoutes } from './modules/users/routes';
import { socialRoutes } from './modules/social/routes';
import { meSubmissionRoutes, submissionRoutes } from './modules/submissions/routes';
import { walletRoutes } from './modules/wallet/routes';
import { createDevMoneyDeps, type MoneyDeps } from './money-deps';
import { createDevPublishDeps, type PublishDeps } from './publish-deps';
import type { AppEnv } from './types';

/** Tamaño máximo de un cuerpo JSON. Los archivos van directo a Storage con URL firmada. */
const MAX_BODY_BYTES = 1024 * 1024;

export interface AppDeps {
  logger: Logger;
  /** Base de datos. Sin ella (algunos tests) solo responden `/health` y los errores. */
  db?: Database;
  /** Login (Better Auth). Va junto con `db`. */
  auth?: Auth;
  /**
   * Cifrado y proveedores de los módulos de dinero. `index.ts` los arma desde el entorno; si
   * faltan (tests, scripts), se usan los de desarrollo: clave fija y proveedores falsos sin red.
   */
  money?: MoneyDeps;
  /**
   * Redes sociales y cifrado de los módulos de Publicar. Si faltan, redes falsas sin red y el
   * mismo cifrado que el dinero.
   */
  publish?: PublishDeps;
  /**
   * Reloj de la API. Por defecto, la hora real. La foto de demo y algunos tests lo fijan para que
   * las respuestas («Termina en 6 días», «esta semana») no dependan del día en que se generan.
   */
  now?: () => Date;
}

/**
 * Arma la app de Hono: middlewares globales y módulos. Sin efectos al importarla (no escucha
 * ningún puerto): `index.ts` la sirve y los tests la llaman con `app.request()`.
 */
export function createApp({ logger, db, auth, money, publish, now = () => new Date() }: AppDeps) {
  // Rutas públicas de la API (CLAUDE.md §11). Cada fase monta aquí sus módulos:
  // .route('/campaigns', campaignRoutes), .route('/me', meRoutes)…
  const v1 = new Hono<AppEnv>();
  if (auth) v1.use(sessionMiddleware(auth));
  if (db) {
    v1.route('/countries', countryRoutes(db));
    v1.route('/campaigns', campaignRoutes(db, now));
    v1.route('/me', meCampaignRoutes(db, now));
  }
  if (db && auth) {
    // Mi dinero y retiros (fases 6 y 7). Todo con sesión salvo los webhooks (firma del proveedor).
    const moneyDeps = money ?? createDevMoneyDeps({ now });
    v1.route('/me', walletRoutes(db, moneyDeps));
    v1.route('/me/kyc', kycRoutes(db, moneyDeps));
    v1.route('/me', payoutAccountRoutes(db, moneyDeps));
    v1.route('/payouts', payoutRoutes(db, moneyDeps));
    v1.route('/webhooks', payoutWebhookRoutes(db, moneyDeps));

    // Publicar (fase 4): redes conectadas, videos y apelaciones.
    const publishDeps = publish ?? createDevPublishDeps({ cipher: moneyDeps.cipher, now });
    v1.route('/me/social-accounts', socialRoutes(db, publishDeps));
    v1.route('/me', meSubmissionRoutes(db));
    v1.route('/submissions', submissionRoutes(db, publishDeps));
  }
  if (db && auth) {
    // Comunicación y perfil (fases 8 y 9), todo con sesión. Las respuestas del equipo no tienen
    // ruta: entran por `support/service.replyAsStaff` (panel, fase 5).
    v1.route('/me', profileRoutes(db));
    v1.route('/me', notificationRoutes(db));
    v1.route('/me', conversationRoutes(db));
    v1.route('/campaigns', campaignChatRoutes(db));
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
  if (auth) app.route(AUTH_BASE_PATH, authRoutes(auth));

  app.onError(errorHandler(logger));
  app.notFound(notFoundHandler);
  return app;
}

export type App = ReturnType<typeof createApp>;
