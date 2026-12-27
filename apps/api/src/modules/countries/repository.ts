import { countries, countryPayoutMethods, type Database } from '@billete/db';
import { and, asc, eq } from 'drizzle-orm';

/** Países activos, una fila por método de cobro activo (o una sola, sin método, si no tiene). */
export function findEnabledCountriesWithMethods(db: Database) {
  return db
    .select({
      code: countries.code,
      name: countries.name,
      dialCode: countries.dialCode,
      method: countryPayoutMethods.method,
      minPayoutCents: countryPayoutMethods.minPayoutCents,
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
}
