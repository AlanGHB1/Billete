/** Arranque HTTP de la API: `pnpm --filter api dev`. */
import { createAuth, createConsoleOtpSender } from '@billete/auth';
import { createDb, type Database } from '@billete/db';
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { DEV_AUTH_SECRET, loadEnv } from './env';
import { createCipher, DEV_ENCRYPTION_KEY } from './lib/crypto';
import { createLogger } from './lib/logger';
import { createDevMoneyDeps } from './money-deps';
import { createDevPublishDeps } from './publish-deps';

const env = loadEnv();
const logger = createLogger(env);

/**
 * Con `DATABASE_URL`, Postgres (Supabase). Sin ella (solo fuera de producción), una base en
 * memoria con las migraciones y la configuración base: sirve para probar el login en local sin
 * claves. Se borra al cerrar la API.
 */
async function openDatabase(): Promise<{ db: Database; close: () => Promise<unknown> }> {
  if (env.DATABASE_URL) return createDb(env.DATABASE_URL);
  const [{ createTestDb }, { seedBase }] = await Promise.all([
    import('@billete/db/testing'),
    import('@billete/db/seeds'),
  ]);
  const memory = await createTestDb();
  await seedBase(memory.db);
  logger.warn('sin DATABASE_URL: base de datos en memoria (se borra al cerrar la API)');
  return memory;
}

const database = await openDatabase();
const auth = createAuth({
  db: database.db,
  // Hasta que haya proveedor (CLAUDE.md §17) el código sale por la consola. En producción la
  // API no arranca con esto (env.ts).
  otpSender: createConsoleOtpSender((line) => process.stdout.write(`${line}\n`)),
  secret: env.BETTER_AUTH_SECRET ?? DEV_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL ?? `http://localhost:${env.PORT}`,
  isProduction: env.NODE_ENV === 'production',
});
if (env.OTP_PROVIDER === 'console') {
  // Quien lea esta consola puede entrar con cualquier número: solo en una computadora propia.
  logger.warn('los códigos de acceso salen en esta consola: úsala solo en tu computadora');
}
// Dinero: en producción ENCRYPTION_KEY es obligatoria y no se aceptan proveedores falsos
// (env.ts); hasta conectar PayPal y Binance (fase 7), solo existen los falsos, sin red.
const money = createDevMoneyDeps({
  cipher: createCipher(env.ENCRYPTION_KEY ?? DEV_ENCRYPTION_KEY),
});
// Redes: solo existen las falsas hasta que TikTok apruebe la app; producción no arranca con ellas.
const publish = createDevPublishDeps({ cipher: money.cipher });
const app = createApp({ logger, db: database.db, auth, money, publish });

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  logger.info({ port: info.port }, `API lista en http://localhost:${info.port}`);
});

// Railway manda SIGTERM al publicar una versión nueva: se terminan las peticiones en curso.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    logger.info({ signal }, 'cerrando la API');
    server.close((error) => {
      if (error) logger.error({ err: error }, 'error al cerrar');
      void database.close().finally(() => process.exit(error ? 1 : 0));
    });
  });
}
