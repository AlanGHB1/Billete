import { apiErrorResponseSchema } from '@billete/shared';
import { pino } from 'pino';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

const app = createApp({ logger: pino({ level: 'silent' }) });

describe('API', () => {
  it('GET /health responde que está viva', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('cada respuesta lleva un X-Request-Id', async () => {
    const res = await app.request('/health');
    expect(res.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('respeta el X-Request-Id que manda el cliente', async () => {
    const res = await app.request('/health', { headers: { 'X-Request-Id': 'abc-123' } });
    expect(res.headers.get('x-request-id')).toBe('abc-123');
  });

  it('agrega headers de seguridad', async () => {
    const res = await app.request('/health');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('una ruta que no existe responde NOT_FOUND con la forma de error de la API', async () => {
    const res = await app.request('/v1/no-existe');
    expect(res.status).toBe(404);
    const body = apiErrorResponseSchema.parse(await res.json());
    expect(body.error.code).toBe('NOT_FOUND');
  });

  it('rechaza cuerpos de más de 1 MB con PAYLOAD_TOO_LARGE', async () => {
    const res = await app.request('/v1/algo', {
      method: 'POST',
      body: 'x'.repeat(1024 * 1024 + 1),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status).toBe(413);
    expect(apiErrorResponseSchema.parse(await res.json()).error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
