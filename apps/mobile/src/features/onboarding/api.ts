import { countryListSchema, type Country } from '@billete/shared';
import { api } from '../../lib/apiClient';

/** Países donde ya estamos, con cómo se cobra y desde cuánto se retira (`GET /v1/countries`). */
export async function fetchActiveCountries(): Promise<Country[]> {
  const response = await api.v1.countries.$get();
  return countryListSchema.parse(await response.json()).items;
}
