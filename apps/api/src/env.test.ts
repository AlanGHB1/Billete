import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

const PRODUCTION = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgres://usuario:clave@db.example.com:5432/postgres',
  BETTER_AUTH_SECRET: 'x'.repeat(40),
  BETTER_AUTH_URL: 'https://api.billete.app',
};

describe('loadEnv', () => {
  it('usa valores por defecto razonables', () => {
    expect(loadEnv({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      OTP_PROVIDER: 'console',
      PAYOUT_PROVIDER: 'fake',
      SOCIAL_PROVIDER: 'fake',
    });
  });

  it('trata las variables vacías del .env como no definidas', () => {
    expect(loadEnv({ PORT: '', DATABASE_URL: '' })).toMatchObject({ PORT: 3000 });
    expect(loadEnv({ DATABASE_URL: '' }).DATABASE_URL).toBeUndefined();
  });

  it('nombra la variable que falla, sin mostrar su valor', () => {
    expect(() => loadEnv({ PORT: 'clave-secreta' })).toThrow(/PORT/);
    expect(() => loadEnv({ PORT: 'clave-secreta' })).not.toThrow(/clave-secreta/);
  });

  it('el secreto del login tiene al menos 32 caracteres', () => {
    expect(() => loadEnv({ BETTER_AUTH_SECRET: 'corto' })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('con una base de datos de verdad exige un secreto propio, también en desarrollo', () => {
    const DATABASE_URL = 'postgres://usuario:clave@localhost:5432/billete';
    expect(() => loadEnv({ DATABASE_URL })).toThrow(/BETTER_AUTH_SECRET/);
    expect(loadEnv({ DATABASE_URL, BETTER_AUTH_SECRET: 'x'.repeat(40) }).DATABASE_URL).toBe(
      DATABASE_URL,
    );
  });

  it('el código en la consola solo vale con la base en memoria o una base local', () => {
    const BETTER_AUTH_SECRET = 'x'.repeat(40);
    expect(loadEnv({}).OTP_PROVIDER).toBe('console');
    for (const host of ['localhost', '127.0.0.1', '[::1]']) {
      const DATABASE_URL = `postgres://usuario:clave@${host}:5432/billete`;
      expect(loadEnv({ DATABASE_URL, BETTER_AUTH_SECRET }).OTP_PROVIDER).toBe('console');
    }
    // Una base compartida (Supabase), aunque sea en desarrollo: no arranca.
    expect(() => loadEnv({ DATABASE_URL: PRODUCTION.DATABASE_URL, BETTER_AUTH_SECRET })).toThrow(
      /OTP_PROVIDER/,
    );
  });

  it('en producción exige base de datos, secreto y dirección', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
      /DATABASE_URL.*BETTER_AUTH_SECRET.*BETTER_AUTH_URL.*ENCRYPTION_KEY/,
    );
  });

  it('en producción no arranca mientras el código salga por la consola', () => {
    expect(() => loadEnv(PRODUCTION)).toThrow(/OTP_PROVIDER/);
    expect(() => loadEnv(PRODUCTION)).not.toThrow(/clave/);
  });

  it('la clave de cifrado son 32 bytes en base64', () => {
    expect(() => loadEnv({ ENCRYPTION_KEY: 'corta' })).toThrow(/ENCRYPTION_KEY/);
    const key = Buffer.alloc(32, 7).toString('base64');
    expect(loadEnv({ ENCRYPTION_KEY: key }).ENCRYPTION_KEY).toBe(key);
  });

  it('en producción no arranca con los proveedores de pago falsos', () => {
    expect(() => loadEnv(PRODUCTION)).toThrow(/PAYOUT_PROVIDER/);
  });

  it('en producción no arranca con las redes sociales falsas', () => {
    expect(() => loadEnv(PRODUCTION)).toThrow(/SOCIAL_PROVIDER/);
  });
});
