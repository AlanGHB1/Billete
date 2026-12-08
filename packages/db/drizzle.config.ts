import { defineConfig } from 'drizzle-kit';

/**
 * Solo para `drizzle-kit generate` (crear migraciones a partir del esquema): no se conecta a
 * ninguna base. Las migraciones se aplican con `pnpm db:migrate` (src/cli/migrate.ts).
 * Nunca usar `drizzle-kit push`: todo cambio pasa por una migración versionada.
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './schema/index.ts',
  out: './migrations',
  strict: true,
  verbose: true,
});
