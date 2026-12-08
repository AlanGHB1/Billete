import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../schema';
import { MIGRATIONS_FOLDER } from './client';

/**
 * Base de datos Postgres en memoria (PGlite) con todas las migraciones aplicadas.
 * Para los tests de este paquete y de la API: no hace falta Supabase ni Docker.
 *
 * `beforeMigrate` corre SQL antes de migrar (ej. crear los roles de Supabase).
 */
export async function createTestDb(
  options: { beforeMigrate?: (client: PGlite) => Promise<void> } = {},
) {
  const client = new PGlite();
  await options.beforeMigrate?.(client);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db, client, close: () => client.close() };
}

/** Código SQLSTATE de un error de Postgres, venga directo o envuelto por Drizzle. */
export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === 'object' && 'code' in current && typeof current.code === 'string') {
      return current.code;
    }
    current = typeof current === 'object' && 'cause' in current ? current.cause : undefined;
  }
  return undefined;
}
