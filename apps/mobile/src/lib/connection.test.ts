import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { ApiError, type apiRequest } from './api';
import { api } from './apiClient';
import { resolveApiUrl, resolveAppMode } from './config';
import { shouldPersistQuery, shouldRetry } from './query';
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

describe('modo de la app', () => {
  it('con dirección de la API es la app de verdad', () => {
    expect(resolveAppMode({ apiUrl: 'https://api.billete.app', isDev: false })).toBe('live');
  });

  it('sin dirección, el demo solo vale en desarrollo o pedido con EXPO_PUBLIC_DEMO=1', () => {
    expect(resolveAppMode({ apiUrl: '', isDev: true })).toBe('demo');
    expect(resolveAppMode({ apiUrl: '', isDev: false, demoFlag: '1' })).toBe('demo');
  });

  it('una app publicada sin dirección queda bloqueada (nunca entra como María)', () => {
    expect(resolveAppMode({ apiUrl: '', isDev: false })).toBe('blocked');
    expect(resolveAppMode({ apiUrl: '', isDev: false, demoFlag: 'true' })).toBe('blocked');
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

describe('respuestas raras de la red (API real)', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
    delete process.env.EXPO_PUBLIC_API_URL;
  });

  /** Copia del cliente con la API real y su propia sesión (la dirección se lee al cargarse). */
  function liveClient() {
    process.env.EXPO_PUBLIC_API_URL = 'http://api.test';
    let client!: { apiRequest: typeof apiRequest; session: typeof useSession };
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const api = require('./api') as { apiRequest: typeof apiRequest };
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const session = require('./session') as { useSession: typeof useSession };
      client = { apiRequest: api.apiRequest, session: session.useSession };
    });
    return client;
  }

  const respond = (body: string, status: number, headers: Record<string, string> = {}) =>
    jest.fn(() => Promise.resolve(new Response(body, { status, headers })));

  it('una página de error del proxy (HTML) es «servicio no disponible», no un fallo raro', async () => {
    const { apiRequest } = liveClient();
    global.fetch = respond('<html>502 Bad Gateway</html>', 502);
    await expect(apiRequest('/v1/me')).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
      status: 502,
    });
  });

  it('una wifi con página de acceso (HTML con 200) es un error de la API', async () => {
    const { apiRequest } = liveClient();
    global.fetch = respond('<html>Conéctate a la wifi</html>', 200);
    await expect(apiRequest('/v1/me')).rejects.toBeInstanceOf(Error);
    await expect(apiRequest('/v1/me')).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });

  it('un 401 que llega tarde no borra la sesión con la que se entró después', async () => {
    const { apiRequest, session } = liveClient();
    session.setState({ status: 'signedIn', token: 'viejo' });
    let answer!: (r: Response) => void;
    global.fetch = jest.fn(() => new Promise<Response>((resolve) => (answer = resolve)));
    const pending = apiRequest('/v1/me');
    session.setState({ status: 'signedIn', token: 'nuevo' });
    answer(new Response('{"error":{"code":"UNAUTHORIZED","message":"x"}}', { status: 401 }));
    await expect(pending).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(session.getState().token).toBe('nuevo');
  });

  it('un token renovado que llega después de cerrar sesión no vuelve a abrirla', async () => {
    const { apiRequest, session } = liveClient();
    session.setState({ status: 'signedIn', token: 'viejo' });
    let answer!: (r: Response) => void;
    global.fetch = jest.fn(() => new Promise<Response>((resolve) => (answer = resolve)));
    const pending = apiRequest('/v1/me');
    session.setState({ status: 'signedOut', token: null });
    answer(new Response('{}', { status: 200, headers: { 'set-auth-token': 'renovado' } }));
    await pending;
    expect(session.getState()).toMatchObject({ status: 'signedOut', token: null });
  });
});

describe('lo que se guarda en el teléfono (sin conexión)', () => {
  const query = (queryKey: unknown[], status: 'success' | 'error' = 'success') => ({
    queryKey,
    state: { status },
  });

  it('trabajos, tu dinero, tus videos y notificaciones', () => {
    expect(shouldPersistQuery(query(['jobs', 'list', 'all']))).toBe(true);
    expect(shouldPersistQuery(query(['dinero', 'balance']))).toBe(true);
    expect(shouldPersistQuery(query(['dinero', 'movements']))).toBe(true);
    expect(shouldPersistQuery(query(['publicar', 'my-work', 'x']))).toBe(true);
    expect(shouldPersistQuery(query(['notificaciones', 'list']))).toBe(true);
  });

  it('nunca datos de cobro, de identidad, el perfil, las redes ni los chats', () => {
    expect(shouldPersistQuery(query(['dinero', 'kyc']))).toBe(false);
    expect(shouldPersistQuery(query(['dinero', 'payout-accounts']))).toBe(false);
    expect(shouldPersistQuery(query(['perfil', 'me']))).toBe(false);
    expect(shouldPersistQuery(query(['perfil', 'kyc']))).toBe(false);
    expect(shouldPersistQuery(query(['publicar', 'social']))).toBe(false);
    expect(shouldPersistQuery(query(['publicar', 'chat', 'x']))).toBe(false);
    expect(shouldPersistQuery(query(['ayuda', 'messages', 'x']))).toBe(false);
  });

  it('solo lo que cargó bien', () => {
    expect(shouldPersistQuery(query(['jobs', 'list', 'all'], 'error'))).toBe(false);
  });
});
