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

interface ApiRouteDeps {
  db: Database;
  auth: Auth;
  money: MoneyDeps;
  publish: PublishDeps;
  now: () => Date;
}

/**
 * Rutas públicas de la API (CLAUDE.md §11). Van **encadenadas** para que su tipo llegue al
 * cliente tipado (`hono/client`) de la app y el panel (idea de Alan). Cada fase suma aquí sus
 * módulos, en este orden: varios montan en `/me`.
 */
function v1Routes({ db, auth, money, publish, now }: ApiRouteDeps) {
  return (
    new Hono<AppEnv>()
      .use(sessionMiddleware(auth))
      // Entrada y Trabajos (fases 2 y 3).
      .route('/countries', countryRoutes(db))
      .route('/campaigns', campaignRoutes(db, now))
      .route('/me', meCampaignRoutes(db, now))
      // Mi dinero y retiros (fases 6 y 7). Todo con sesión salvo los webhooks (firma del proveedor).
      .route('/me', walletRoutes(db, money))
      .route('/me/kyc', kycRoutes(db, money))
      .route('/me', payoutAccountRoutes(db, money))
      .route('/payouts', payoutRoutes(db, money))
      .route('/webhooks', payoutWebhookRoutes(db, money))
      // Publicar (fase 4): redes conectadas, videos y apelaciones.
      .route('/me/social-accounts', socialRoutes(db, publish))
      .route('/me', meSubmissionRoutes(db))
      .route('/submissions', submissionRoutes(db, publish))
      // Comunicación y perfil (fases 8 y 9), todo con sesión. Las respuestas del equipo no tienen
      // ruta: entran por `support/service.replyAsStaff` (panel, fase 5).
      .route('/me', profileRoutes(db))
      .route('/me', notificationRoutes(db))
      .route('/me', conversationRoutes(db))
      .route('/campaigns', campaignChatRoutes(db))
  );
}

/** La API con base de datos y login: `/health` y `/v1`. Su tipo es `AppType`. */
function apiRoutes(deps: ApiRouteDeps) {
  return new Hono<AppEnv>().route('/health', healthRoutes(deps.db)).route('/v1', v1Routes(deps));
}

/**
 * Arma la app de Hono: middlewares globales y módulos. Sin efectos al importarla (no escucha
 * ningún puerto): `index.ts` la sirve y los tests la llaman con `app.request()`.
 */
export function createApp({ logger, db, auth, money, publish, now = () => new Date() }: AppDeps) {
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
    // Si faltan (tests, scripts), cifrado y proveedores de desarrollo: clave fija y sin red.
    const moneyDeps = money ?? createDevMoneyDeps({ now });
    const publishDeps = publish ?? createDevPublishDeps({ cipher: moneyDeps.cipher, now });
    app.route('/', apiRoutes({ db, auth, money: moneyDeps, publish: publishDeps, now }));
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
