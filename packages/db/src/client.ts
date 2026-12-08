import type { PgDatabase, PgQueryResultHKT, PgTransaction } from 'drizzle-orm/pg-core';
import type { ExtractTablesWithRelations } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import * as schema from '../schema';

export type Schema = typeof schema;

/** La base de datos con el esquema de Billete, sea Postgres (Supabase) o PGlite (tests). */
export type Database = PgDatabase<PgQueryResultHKT, Schema>;

/** Una transacción abierta con `db.transaction(...)`. */
export type Transaction = PgTransaction<
  PgQueryResultHKT,
  Schema,
  ExtractTablesWithRelations<Schema>
>;

/** Carpeta de las migraciones SQL (generadas por drizzle-kit + las escritas a mano). */
export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../migrations', import.meta.url));

/**
 * Conexión a Postgres para la API y el worker.
 * `prepare: false` porque el pooler de Supabase en modo transacción no admite sentencias
 * preparadas. Nunca registra la URL (lleva la contraseña).
 */
export function createDb(url: string, options: { maxConnections?: number } = {}) {
  const client = postgres(url, { prepare: false, max: options.maxConnections ?? 10 });
  const db = drizzle(client, { schema });
  return { db, close: () => client.end() };
}
