import { describe, expect, it } from 'vitest';
import { formatCount } from './count';

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1000, '1.000'],
    [3400, '3.400'],
    [10000, '10.000'],
    [50000, '50.000'],
    [1234567, '1.234.567'],
  ])('%i → %s', (value, expected) => {
    expect(formatCount(value)).toBe(expected);
  });

  it('negativos con el signo menos tipográfico', () => {
    expect(formatCount(-1500)).toBe('−1.500');
  });

  it.each([1.5, Number.NaN])('rechaza %s', (value) => {
    expect(() => formatCount(value)).toThrow(TypeError);
  });
});
