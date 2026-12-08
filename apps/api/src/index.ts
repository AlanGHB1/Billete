/** Arranque HTTP de la API: `pnpm --filter api dev`. */
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadEnv } from './env';
import { createLogger } from './lib/logger';

const env = loadEnv();
const logger = createLogger(env);
const app = createApp({ logger });

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info({ port: info.port }, `API lista en http://localhost:${info.port}`);
});

// Railway manda SIGTERM al publicar una versión nueva: se terminan las peticiones en curso.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    logger.info({ signal }, 'cerrando la API');
    server.close((error) => {
      if (error) logger.error({ err: error }, 'error al cerrar');
      process.exit(error ? 1 : 0);
    });
  });
}
