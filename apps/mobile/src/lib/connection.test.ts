import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { ApiError, type apiRequest } from './api';
import { api } from './apiClient';
import { resolveApiUrl } from './config';
import { shouldRetry } from './query';
import { useSession } from './session';

describe('dirección de la API', () => {
  it('sin EXPO_PUBLIC_API_URL es el modo demo', () => {
    expect(resolveApiUrl({ envUrl: undefined, hostUri: '192.168.1.20:8081', isDev: true })).toBe(
      '',
    );
  });

  it('una dirección se usa tal cual, sin la barra final', () => {
    expect(resolveApiUrl({ envUrl: 'https://api.billete.app/', isDev: false })).toBe(
      'https://api.billete.app',
    );
  });

  it('«auto» usa la computadora que sirve Expo Go, en el puerto 3000', () => {
    expect(resolveApiUrl({ envUrl: 'auto', hostUri: '192.168.1.20:8081', isDev: true })).toBe(
      'http://192.168.1.20:3000',
    );
  });

  it('«auto» con túnel, sin Expo o fuera de desarrollo se queda en demo', () => {
    expect(resolveApiUrl({ envUrl: 'auto', hostUri: 'abc-anon.exp.direct:80', isDev: true })).toBe(
      '',
    );
    expect(resolveApiUrl({ envUrl: 'auto', hostUri: null, isDev: true })).toBe('');
    expect(resolveApiUrl({ envUrl: 'auto', hostUri: '192.168.1.20:8081', isDev: false })).toBe('');
  });
});

describe('reintentos', () => {
  it('solo sin conexión o con un error del servidor, hasta 2 veces', () => {
    expect(shouldRetry(0, new ApiError('OFFLINE', 0))).toBe(true);
    expect(shouldRetry(1, new ApiError('INTERNAL_ERROR', 503))).toBe(true);
    expect(shouldRetry(2, new ApiError('OFFLINE', 0))).toBe(false);
  });

  it('un 4xx o una respuesta rara no se reintentan', () => {
    expect(shouldRetry(0, new ApiError('NOT_FOUND', 404))).toBe(false);
    expect(shouldRetry(0, new ApiError('RATE_LIMITED', 429))).toBe(false);
    expect(shouldRetry(0, new Error('zod'))).toBe(false);
  });
});

describe('espera máxima', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
    delete process.env.EXPO_PUBLIC_API_URL;
    jest.useRealTimers();
  });

  it('a los 15 s sin respuesta cuenta como sin conexión', async () => {
    jest.useFakeTimers();
    process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
    // Un servidor que nunca contesta: solo se corta si la app aborta la petición.
    global.fetch = jest.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    let request!: Promise<unknown>;
    // Otra copia del módulo, que lee la dirección de la API al cargarse.
    jest.isolateModules(() => {
      // Jest no deja `import()` aquí: solo `require` carga otra copia del módulo.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const isolated = require('./api') as { apiRequest: typeof apiRequest };
      request = isolated.apiRequest('/v1/countries');
    });
    const outcome = expect(request).rejects.toMatchObject({ code: 'OFFLINE' });
    await jest.advanceTimersByTimeAsync(15_000);
    await outcome;
  });
});

describe('cliente tipado', () => {
  it('pasa por apiRequest: en modo demo responde la foto', async () => {
    useSession.setState({ status: 'signedOut', token: null });
    const response = await api.v1.countries.$get();
    const body = (await response.json()) as { items: { code: string; minPayoutCents: number }[] };
    expect(body.items.map((c) => c.code).sort()).toEqual(['US', 'VE']);
    expect(body.items.every((c) => c.minPayoutCents === 1000)).toBe(true);
  });

  it('los errores llegan como ApiError', async () => {
    useSession.setState({ status: 'signedOut', token: null });
    // Sin sesión, «/v1/me» no está en la foto de invitado.
    await expect(api.v1.me.$get()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });
});
