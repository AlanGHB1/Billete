import { describe, expect, it } from '@jest/globals';
import type { Country as ApiCountry } from '@billete/shared';
import { ALL_COUNTRIES, buildCatalog, searchCountries } from './countries';

/** Lo que responde `GET /v1/countries` con el seed base (en otro orden a propósito). */
const API_COUNTRIES: readonly ApiCountry[] = [
  {
    code: 'US',
    name: 'Estados Unidos',
    dialCode: '+1',
    payoutMethods: ['paypal'],
    minPayoutCents: 1000,
  },
  {
    code: 'VE',
    name: 'Venezuela',
    dialCode: '+58',
    payoutMethods: ['paypal', 'binance'],
    minPayoutCents: 1000,
  },
];

describe('países', () => {
  it('lista todos los países con nombre en español y prefijo, en orden alfabético', () => {
    const catalog = buildCatalog(undefined);
    expect(ALL_COUNTRIES.length).toBeGreaterThan(200);
    expect(catalog.find('ES')).toMatchObject({ name: 'España', dialCode: '+34', active: false });
    expect(catalog.find('CO')).toMatchObject({ name: 'Colombia', dialCode: '+57' });
    const names = ALL_COUNTRIES.map((c) => c.name);
    expect(names.indexOf('Afganistán')).toBeLessThan(names.indexOf('Zimbabue'));
  });

  it('sin la lista de la API, ningún país está activo (no lo decide la app)', () => {
    const catalog = buildCatalog(undefined);
    expect(catalog.active).toEqual([]);
    expect(catalog.all.some((c) => c.active)).toBe(false);
    // El prefijo de partida sigue siendo Venezuela, aunque aún no se sepa si está activa.
    expect(catalog.defaultCountry).toMatchObject({ code: 'VE', dialCode: '+58', active: false });
  });

  it('activa los países que manda la API, con sus formas de cobro y su mínimo', () => {
    const catalog = buildCatalog(API_COUNTRIES);
    // Primero el mercado principal, aunque la API los mande en otro orden.
    expect(catalog.active.map((c) => c.code)).toEqual(['VE', 'US']);
    expect(catalog.all.filter((c) => c.active)).toHaveLength(2);
    expect(catalog.find('VE')).toMatchObject({
      active: true,
      payoutMethods: ['paypal', 'binance'],
      minPayoutCents: 1000,
    });
    expect(catalog.find('ES')).toMatchObject({ active: false, payoutMethods: [] });
    expect(catalog.find('ES')?.minPayoutCents).toBeNull();
    expect(catalog.find(undefined)).toBeUndefined();
  });

  it('busca sin tildes, por código y por prefijo', () => {
    const codes = (q: string) => searchCountries(ALL_COUNTRIES, q).map((c) => c.code);
    expect(codes('peru')).toContain('PE');
    expect(codes('MEXICO')).toContain('MX');
    expect(codes('es')).toContain('ES');
    expect(codes('+58')).toEqual(['VE']);
    expect(codes('34')).toContain('ES');
    expect(codes('zzzz')).toHaveLength(0);
    expect(searchCountries(ALL_COUNTRIES, '  ')).toBe(ALL_COUNTRIES);
  });
});
