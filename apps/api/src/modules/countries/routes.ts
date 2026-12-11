import { countries, countryPayoutMethods, type Database } from '@billete/db';
import { and, asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/**
 * `GET /v1/countries`: países donde se puede crear cuenta (R2, R2f) y cómo se cobra en cada uno.
 * Solo los activos: la lista la decide la base de datos, no la app (decisión de Alan).
 */
export function countryRoutes(db: Database) {
  return new Hono<AppEnv>().get('/', async (c) => {
    const rows = await db
      .select({
        code: countries.code,
        name: countries.name,
        dialCode: countries.dialCode,
        method: countryPayoutMethods.method,
      })
      .from(countries)
      .leftJoin(
        countryPayoutMethods,
        and(
          eq(countryPayoutMethods.countryCode, countries.code),
          eq(countryPayoutMethods.enabled, true),
        ),
      )
      .where(eq(countries.enabled, true))
      .orderBy(asc(countries.name), asc(countryPayoutMethods.method));

    const byCode = new Map<
      string,
      { code: string; name: string; dialCode: string; payoutMethods: string[] }
    >();
    for (const row of rows) {
      const item = byCode.get(row.code) ?? {
        code: row.code,
        name: row.name,
        dialCode: row.dialCode,
        payoutMethods: [],
      };
      if (row.method) item.payoutMethods.push(row.method);
      byCode.set(row.code, item);
    }
    // La lista cambia poco: el móvil puede guardarla un rato.
    c.header('Cache-Control', 'public, max-age=300');
    return c.json({ items: [...byCode.values()] });
  });
}
