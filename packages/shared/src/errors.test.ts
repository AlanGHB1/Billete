import { describe, expect, it } from 'vitest';
import { AppError, ERROR_CODES, ERRORS, apiErrorResponseSchema, isErrorCode } from './errors';

describe('ERRORS', () => {
  it('cada código tiene un httpStatus de error y una clave i18n propia', () => {
    const keys = new Set<string>();
    for (const code of ERROR_CODES) {
      const { httpStatus, userMessageKey } = ERRORS[code];
      expect(httpStatus).toBeGreaterThanOrEqual(400);
      expect(httpStatus).toBeLessThan(600);
      expect(userMessageKey).toBe(`errors:${code.toLowerCase()}`);
      keys.add(userMessageKey);
    }
    expect(keys.size).toBe(ERROR_CODES.length);
  });

  it('isErrorCode distingue códigos conocidos', () => {
    expect(isErrorCode('NOT_FOUND')).toBe(true);
    expect(isErrorCode('ALGO_NUEVO')).toBe(false);
    expect(isErrorCode('toString')).toBe(false);
    expect(isErrorCode(404)).toBe(false);
  });
});

describe('AppError', () => {
  it('toma el httpStatus y la clave del código', () => {
    const error = new AppError('INVALID_TRANSITION', 'counting → paid no está permitido');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('AppError');
    expect(error.httpStatus).toBe(409);
    expect(error.userMessageKey).toBe('errors:invalid_transition');
  });

  it('toResponse devuelve la forma estándar de la API', () => {
    const body = new AppError('NOT_FOUND').toResponse();
    expect(body).toEqual({ error: { code: 'NOT_FOUND', message: 'NOT_FOUND' } });
    expect(apiErrorResponseSchema.parse(body)).toEqual(body);
  });

  it('una app vieja puede leer un código que todavía no conoce', () => {
    const parsed = apiErrorResponseSchema.safeParse({
      error: { code: 'PAYOUT_BELOW_MINIMUM', message: '...' },
    });
    expect(parsed.success).toBe(true);
  });
});
