import { describe, expect, it } from '@jest/globals';
import { TEST_API_URL, goOffline, json, mockApi, requestsTo } from '../test-api';
import { ApiError, apiFetch, apiUrl, resolveApiUrl } from './apiClient';
import { errorMessageKey } from './errors';
import { saveSessionToken } from './secureStorage';

describe('resolveApiUrl', () => {
  it('usa EXPO_PUBLIC_API_URL si está, sin la barra final', () => {
    expect(
      resolveApiUrl({
        envUrl: 'https://api.billete.app/',
        hostUri: '192.168.1.5:8081',
        isDev: true,
      }),
    ).toBe('https://api.billete.app');
  });

  it('en desarrollo, la misma computadora que sirve la app, en el puerto 3000', () => {
    expect(resolveApiUrl({ hostUri: '192.168.1.5:8081', isDev: true })).toBe(
      'http://192.168.1.5:3000',
    );
  });

  it('con el túnel de Expo o fuera de desarrollo, sin dirección', () => {
    expect(resolveApiUrl({ hostUri: 'abc-anonymous-8081.exp.direct', isDev: true })).toBeNull();
    expect(resolveApiUrl({ hostUri: '192.168.1.5:8081', isDev: false })).toBeNull();
    expect(resolveApiUrl({ hostUri: null, isDev: true })).toBeNull();
  });
});

async function caught(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) return error;
    throw error;
  }
  throw new Error('No falló');
}

describe('apiFetch', () => {
  it('manda el token guardado como Bearer y el cuerpo como JSON', async () => {
    mockApi({ 'POST /eco': () => json({ ok: true }) });
    await saveSessionToken('token-1');
    await apiFetch(apiUrl('/eco'), { method: 'POST', body: '{}' });
    const [request] = requestsTo('POST /eco');
    expect(request?.headers.get('authorization')).toBe('Bearer token-1');
    expect(request?.headers.get('content-type')).toBe('application/json');
    expect(apiUrl('/eco')).toBe(`${TEST_API_URL}/eco`);
  });

  it('convierte un error de la API en ApiError con su código y la espera pedida', async () => {
    mockApi({
      'GET /limite': () =>
        json(
          { error: { code: 'RATE_LIMITED', message: 'x' } },
          { status: 429, headers: { 'retry-after': '30' } },
        ),
    });
    const error = await caught(apiFetch(apiUrl('/limite')));
    expect(error).toMatchObject({ code: 'RATE_LIMITED', status: 429, retryAfterSeconds: 30 });
  });

  it('una respuesta con error que no es de la API queda como «unknown»', async () => {
    mockApi({ 'GET /proxy': () => new Response('<html>Bad gateway</html>', { status: 502 }) });
    const error = await caught(apiFetch(apiUrl('/proxy')));
    expect(error).toMatchObject({ code: 'unknown', status: 502 });
  });

  it('sin red, el error es «offline»', async () => {
    goOffline();
    const error = await caught(apiFetch(apiUrl('/v1/countries')));
    expect(error).toMatchObject({ code: 'offline', status: 0 });
  });
});

describe('errorMessageKey', () => {
  it('traduce el código de la API al texto en español', () => {
    expect(errorMessageKey(new ApiError('OTP_INVALID', 400))).toBe('errors:otp_invalid');
    expect(errorMessageKey(new ApiError('NEEDS_SIGN_UP', 404))).toBe('errors:needs_sign_up');
    expect(errorMessageKey(new ApiError('offline', 0))).toBe('errors:offline');
    expect(errorMessageKey(new ApiError('not_configured', 0))).toBe('errors:api_not_configured');
  });

  it('un código que esta versión no conoce, o un error cualquiera, muestra el genérico', () => {
    expect(errorMessageKey(new ApiError('ALGO_NUEVO', 400))).toBe('errors:unknown');
    expect(errorMessageKey(new Error('x'))).toBe('errors:unknown');
  });
});
