import { describe, expect, it } from '@jest/globals';
import { readReturnTo, safeReturnTo } from './returnTo';

describe('safeReturnTo', () => {
  it.each(['/trabajo/123', '/trabajo/0190a1b2-c3d4', '/inicio'])('acepta %s', (path) => {
    expect(safeReturnTo(path)).toBe(path);
  });

  it.each([
    'https://otra.web',
    '//otra.web/trabajo',
    'javascript:alert(1)',
    'billete://trabajo/1',
    'trabajo/1',
    '/trabajo/1?x=https://otra.web',
    '',
  ])('rechaza %s', (path) => {
    expect(safeReturnTo(path)).toBeUndefined();
  });

  it('rechaza listas y vacíos', () => {
    expect(safeReturnTo(['/a', '/b'])).toBeUndefined();
    expect(safeReturnTo(undefined)).toBeUndefined();
  });
});

describe('readReturnTo', () => {
  it('necesita destino válido y nombre', () => {
    expect(readReturnTo({ returnTo: '/trabajo/1', returnLabel: ' Warzone ' })).toEqual({
      path: '/trabajo/1',
      label: 'Warzone',
    });
    expect(readReturnTo({ returnTo: '/trabajo/1' })).toBeUndefined();
    expect(readReturnTo({ returnTo: 'https://x', returnLabel: 'X' })).toBeUndefined();
  });
});
