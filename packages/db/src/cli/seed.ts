/**
 * `pnpm db:seed`: configuración base + datos de ejemplo (María, trabajos del mapa…).
 * `pnpm --filter @billete/db seed:base`: solo la configuración base (la que va a producción).
 * Los datos de ejemplo nunca se cargan con `NODE_ENV=production`.
 */
import { createDb } from '../client';
import { seedBase, seedDemo } from '../../seeds';

const url = process.env.DIRECT_DATABASE_URL;
if (!url) {
  console.error('Falta DIRECT_DATABASE_URL (ver .env.example).');
  process.exit(1);
}

const baseOnly = process.argv.includes('--base-only');
const isProduction = process.env.NODE_ENV === 'production';

const { db, close } = createDb(url, { maxConnections: 1 });
try {
  await seedBase(db);
  console.warn('Configuración base cargada.');

  if (baseOnly) {
    // Nada más.
  } else if (isProduction) {
    console.warn('NODE_ENV=production: no se cargan los datos de ejemplo.');
  } else {
    const result = await seedDemo(db);
    console.warn(
      result.skipped ? 'Los datos de ejemplo ya estaban.' : 'Datos de ejemplo cargados.',
    );
  }
} finally {
  await close();
}
