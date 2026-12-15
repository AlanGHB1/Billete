import type { Database } from '@billete/db';
import type { Country } from '@billete/shared';
import { findEnabledCountriesWithMethods } from './repository';

/**
 * Países donde se puede crear cuenta, cada uno con sus métodos de cobro activos y el mínimo de
 * retiro más bajo entre ellos.
 */
export async function listCountries(db: Database): Promise<Country[]> {
  const byCode = new Map<string, Country>();
  for (const row of await findEnabledCountriesWithMethods(db)) {
    const item = byCode.get(row.code) ?? {
      code: row.code,
      name: row.name,
      dialCode: row.dialCode,
      payoutMethods: [],
      minPayoutCents: null,
    };
    if (row.method) item.payoutMethods.push(row.method);
    if (row.minPayoutCents !== null) {
      item.minPayoutCents = Math.min(item.minPayoutCents ?? row.minPayoutCents, row.minPayoutCents);
    }
    byCode.set(row.code, item);
  }
  return [...byCode.values()];
}
