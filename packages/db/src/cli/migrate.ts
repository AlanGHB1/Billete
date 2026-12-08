/**
 * `pnpm db:migrate`: aplica las migraciones pendientes.
 * Usa `DIRECT_DATABASE_URL` (conexión directa de Supabase, no el pooler).
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { MIGRATIONS_FOLDER } from '../client';

const url = process.env.DIRECT_DATABASE_URL;
if (!url) {
  console.error('Falta DIRECT_DATABASE_URL (ver .env.example).');
  process.exit(1);
}

const client = postgres(url, { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
  console.warn('Migraciones aplicadas.');
} finally {
  await client.end();
}
