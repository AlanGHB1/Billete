import { describe, expect, it } from 'vitest';
import { amountCentsSchema, formatMoney, moneySchema, positiveAmountCentsSchema } from './money';

describe('formatMoney', () => {
  it.each([
    [2250, '$22.50'],
    [0, '$0.00'],
    [5, '$0.05'],
    [50, '$0.50'],
    [100, '$1.00'],
    [123450, '$1,234.50'],
    [100000000, '$1,000,000.00'],
  ])('%i centavos → %s', (cents, expected) => {
    expect(formatMoney(cents)).toBe(expected);
  });

  it('negativos con el signo menos tipográfico del mapa', () => {
    expect(formatMoney(-2000)).toBe('−$20.00');
  });

  it('con sign "always" los positivos llevan +', () => {
    expect(formatMoney(1240, { sign: 'always' })).toBe('+$12.40');
    expect(formatMoney(-2000, { sign: 'always' })).toBe('−$20.00');
  });

  it('el cero nunca lleva signo', () => {
    expect(formatMoney(0, { sign: 'always' })).toBe('$0.00');
  });

  it('es exacto con montos grandes (sin errores de float)', () => {
    expect(formatMoney(Number.MAX_SAFE_INTEGER)).toBe('$90,071,992,547,409.91');
  });

  it.each([22.5, 0.1, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
    'rechaza %s (no son centavos enteros seguros)',
    (value) => {
      expect(() => formatMoney(value)).toThrow(TypeError);
    },
  );
});

describe('esquemas de dinero', () => {
  it('amountCentsSchema solo acepta enteros', () => {
    expect(amountCentsSchema.safeParse(2250).success).toBe(true);
    expect(amountCentsSchema.safeParse(-2250).success).toBe(true);
    expect(amountCentsSchema.safeParse(22.5).success).toBe(false);
    expect(amountCentsSchema.safeParse('2250').success).toBe(false);
  });

  it('positiveAmountCentsSchema rechaza cero y negativos', () => {
    expect(positiveAmountCentsSchema.safeParse(1).success).toBe(true);
    expect(positiveAmountCentsSchema.safeParse(0).success).toBe(false);
    expect(positiveAmountCentsSchema.safeParse(-1).success).toBe(false);
  });

  it('moneySchema solo acepta USD', () => {
    expect(moneySchema.safeParse({ amount_cents: 1000, currency: 'USD' }).success).toBe(true);
    expect(moneySchema.safeParse({ amount_cents: 1000, currency: 'VES' }).success).toBe(false);
  });
});
