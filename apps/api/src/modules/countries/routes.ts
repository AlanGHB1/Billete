import type { Database } from '@billete/db';
import type { CountryList } from '@billete/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../types';
import { listCountries } from './service';

/**
 * `GET /v1/countries`: países donde se puede crear cuenta (R2, R2f) y cómo se cobra en cada uno.
 * Solo los activos: la lista la decide la base de datos, no la app (decisión de Alan).
 */
export function countryRoutes(db: Database) {
  return new Hono<AppEnv>().get('/', async (c) => {
    const body: CountryList = { items: await listCountries(db) };
    // La lista cambia poco: el móvil puede guardarla un rato.
    c.header('Cache-Control', 'public, max-age=300');
    return c.json(body);
  });
}
