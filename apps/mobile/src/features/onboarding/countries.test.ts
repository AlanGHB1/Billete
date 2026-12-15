import { describe, expect, it } from '@jest/globals';
import {
  ACTIVE_COUNTRIES,
  ALL_COUNTRIES,
  DEFAULT_COUNTRY,
  findCountry,
  searchCountries,
} from './countries';

describe('países', () => {
  it('lista todos los países con nombre en español y prefijo, en orden alfabético', () => {
    expect(ALL_COUNTRIES.length).toBeGreaterThan(200);
    expect(findCountry('ES')).toMatchObject({ name: 'España', dialCode: '+34', active: false });
    expect(findCountry('CO')).toMatchObject({ name: 'Colombia', dialCode: '+57' });
    const names = ALL_COUNTRIES.map((c) => c.name);
    expect(names.indexOf('Afganistán')).toBeLessThan(names.indexOf('Zimbabue'));
  });

  it('solo Venezuela y EE. UU. están activos, con sus formas de cobro', () => {
    expect(ACTIVE_COUNTRIES.map((c) => c.code)).toEqual(['VE', 'US']);
    expect(ALL_COUNTRIES.filter((c) => c.active)).toHaveLength(2);
    expect(DEFAULT_COUNTRY).toMatchObject({ code: 'VE', dialCode: '+58' });
    expect(findCountry('VE')?.payoutMethods).toEqual(['PayPal', 'Binance']);
    expect(findCountry('ES')?.payoutMethods).toEqual([]);
  });

  it('busca sin tildes, por código y por prefijo', () => {
    expect(searchCountries('peru').map((c) => c.code)).toContain('PE');
    expect(searchCountries('MEXICO').map((c) => c.code)).toContain('MX');
    expect(searchCountries('es').map((c) => c.code)).toContain('ES');
    expect(searchCountries('+58').map((c) => c.code)).toEqual(['VE']);
    expect(searchCountries('34').map((c) => c.code)).toContain('ES');
    expect(searchCountries('zzzz')).toHaveLength(0);
    expect(searchCountries('  ')).toBe(ALL_COUNTRIES);
  });
});
