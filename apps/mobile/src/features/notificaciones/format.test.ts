import { describe, expect, it } from '@jest/globals';
import { internalDeepLink, knownMethod, knownType, relativeTime, textParams } from './format';

describe('internalDeepLink', () => {
  it.each([
    '/mi-dinero',
    '/trabajo/00000000-0000-7000-8000-000000000001/mi-trabajo',
    '/video/abc_123',
  ])('acepta la ruta interna %s', (link) => {
    expect(internalDeepLink(link)).toBe(link);
  });

  it.each([
    'https://otra.web',
    '//otra.web/trabajo',
    'billete://mi-dinero',
    'mi-dinero',
    'javascript:alert(1)',
    '/trabajo/1?x=https://otra.web',
    '',
  ])('ignora %s', (link) => {
    expect(internalDeepLink(link)).toBeNull();
  });

  it('sin enlace, nada', () => {
    expect(internalDeepLink(null)).toBeNull();
    expect(internalDeepLink(undefined)).toBeNull();
  });
});

describe('knownType y knownMethod', () => {
  it('conoce los tipos de @billete/shared y no inventa los nuevos', () => {
    expect(knownType('submission_paid')).toBe('submission_paid');
    expect(knownType('tipo_del_futuro')).toBeNull();
    expect(knownMethod('paypal')).toBe('paypal');
    expect(knownMethod('zelle')).toBeNull();
    expect(knownMethod(12)).toBeNull();
  });
});

describe('textParams', () => {
  it('formatea el monto de la API sin hacer cuentas', () => {
    expect(textParams({ amountCents: 1240, campaignTitle: 'Warzone' })).toEqual({
      amountCents: 1240,
      campaignTitle: 'Warzone',
      amount: '$12.40',
    });
    expect(textParams({ campaignTitle: 'Warzone' })).toEqual({ campaignTitle: 'Warzone' });
  });
});

describe('relativeTime', () => {
  // Mediodía en la zona del equipo que corre los tests: «hoy» y «ayer» no dependen de la hora.
  const now = new Date(2026, 11, 12, 12, 0, 0);
  const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const MIN = 60 * 1000;

  it('«Ahora», minutos y horas del mismo día', () => {
    expect(relativeTime(ago(20 * 1000), now)).toEqual({ kind: 'now' });
    expect(relativeTime(ago(-5 * MIN), now)).toEqual({ kind: 'now' });
    expect(relativeTime(ago(10 * MIN), now)).toEqual({ kind: 'minutes', count: 10 });
    expect(relativeTime(ago(2 * 60 * MIN + 5 * MIN), now)).toEqual({ kind: 'hours', count: 2 });
  });

  it('«Ayer» y, antes, el día y el mes', () => {
    expect(relativeTime(new Date(2026, 11, 11, 23, 0).toISOString(), now)).toEqual({
      kind: 'yesterday',
    });
    expect(relativeTime(new Date(2026, 9, 12, 9, 0).toISOString(), now)).toEqual({
      kind: 'date',
      label: '12 oct',
    });
  });
});
