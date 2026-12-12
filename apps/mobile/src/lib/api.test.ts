import { describe, expect, it } from '@jest/globals';
import { ApiError, apiRequest, errorMessageKey, isApiError, newIdempotencyKey } from './api';
import { demoKey, readDemo, setDemoResponse } from './demo';
import { useSession } from './session';

describe('modo demo (sin EXPO_PUBLIC_API_URL)', () => {
  it('los GET salen de la foto', async () => {
    useSession.setState({ status: 'signedIn', token: 'demo' });
    const body = await apiRequest<{ items: { code: string }[] }>('/v1/countries');
    expect(body.items.map((c) => c.code)).toContain('VE');
  });

  it('ignora limit y cursor al buscar en la foto', () => {
    expect(readDemo('/v1/countries?limit=20', { guest: false })).toBeDefined();
  });

  it('con sesión usa la respuesta de invitado si no hay otra; un invitado no ve la de María', () => {
    setDemoResponse('/v1/solo-invitado', { ok: 1 }, { guest: true });
    setDemoResponse('/v1/solo-maria', { ok: 2 });
    expect(readDemo('/v1/solo-invitado', { guest: false })).toEqual({ ok: 1 });
    expect(readDemo('/v1/solo-maria', { guest: true })).toBeUndefined();
  });

  it('una ruta que no está en la foto es NOT_FOUND con sesión y UNAUTHORIZED sin ella', async () => {
    useSession.setState({ status: 'signedIn', token: 'demo' });
    await expect(apiRequest('/v1/no-existe')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    useSession.setState({ status: 'signedOut', token: null });
    await expect(apiRequest('/v1/no-existe')).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('lo que cambia datos responde lo que dice `demo`', async () => {
    const result = await apiRequest('/v1/algo', { method: 'POST', demo: () => ({ hecho: true }) });
    expect(result).toEqual({ hecho: true });
  });

  it('una mutación sin respuesta demo falla', async () => {
    await expect(apiRequest('/v1/algo', { method: 'POST' })).rejects.toBeInstanceOf(ApiError);
  });

  it('la foto tiene lo que piden Inicio, Trabajos, Mi dinero y Perfil', () => {
    const withSession = [
      '/v1/campaigns?limit=20',
      '/v1/campaigns?category=clip&limit=20',
      '/v1/me/campaigns?limit=20',
      '/v1/me/next-step',
      '/v1/me/balance',
      '/v1/me/movements',
      '/v1/me/notifications',
      '/v1/me',
    ];
    for (const path of withSession) expect(readDemo(path, { guest: false })).toBeDefined();
    expect(readDemo('/v1/campaigns?limit=20', { guest: true })).toBeDefined();
  });

  it('las claves de la foto distinguen invitado y sesión', () => {
    expect(demoKey('/v1/campaigns', { guest: true })).toBe('GUEST GET /v1/campaigns');
    expect(demoKey('/v1/campaigns', { guest: false })).toBe('GET /v1/campaigns');
  });
});

describe('errores', () => {
  it('traduce el código de la API a su texto', () => {
    expect(errorMessageKey(new ApiError('OTP_INVALID', 400))).toBe('errors:otp_invalid');
    expect(errorMessageKey(new ApiError('OFFLINE', 0))).toBe('errors:offline');
  });

  it('un código que esta versión no conoce muestra el genérico', () => {
    expect(errorMessageKey(new ApiError('ALGO_NUEVO', 400))).toBe('errors:unknown');
    expect(errorMessageKey(new Error('x'))).toBe('errors:unknown');
  });

  it('isApiError compara el código', () => {
    expect(isApiError(new ApiError('NEEDS_SIGN_UP', 404), 'NEEDS_SIGN_UP')).toBe(true);
    expect(isApiError(new Error('NEEDS_SIGN_UP'), 'NEEDS_SIGN_UP')).toBe(false);
  });
});

describe('Idempotency-Key', () => {
  it('es un UUID distinto cada vez', () => {
    const a = newIdempotencyKey();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newIdempotencyKey()).not.toBe(a);
  });
});
