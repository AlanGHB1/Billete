import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

describe('loadEnv', () => {
  it('usa valores por defecto razonables', () => {
    expect(loadEnv({})).toEqual({ NODE_ENV: 'development', PORT: 3000, LOG_LEVEL: 'info' });
  });

  it('trata las variables vacías del .env como no definidas', () => {
    expect(loadEnv({ PORT: '' }).PORT).toBe(3000);
  });

  it('nombra la variable que falla, sin mostrar su valor', () => {
    expect(() => loadEnv({ PORT: 'clave-secreta' })).toThrow(/PORT/);
    expect(() => loadEnv({ PORT: 'clave-secreta' })).not.toThrow(/clave-secreta/);
  });
});
