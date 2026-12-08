import { AppError, apiErrorResponseSchema } from '@billete/shared';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { pino } from 'pino';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { validate } from '../lib/validate';
import type { AppEnv } from '../types';
import { errorHandler, notFoundHandler } from './error-handler';

function setup() {
  const logger = pino({ level: 'silent' });
  const logged = vi.spyOn(logger, 'error');
  const app = new Hono<AppEnv>()
    .get('/app-error', () => {
      throw new AppError('INVALID_TRANSITION', 'counting → submitted no está permitido');
    })
    .get('/http-error', () => {
      throw new HTTPException(401);
    })
    .get('/crash', () => {
      throw new Error('detalle interno con datos: +584125550134');
    })
    .post('/validated', validate('json', z.object({ amount_cents: z.int().positive() })), (c) =>
      c.json(c.req.valid('json')),
    );
  app.onError(errorHandler(logger));
  app.notFound(notFoundHandler);
  return { app, logged };
}

async function errorOf(res: Response) {
  return apiErrorResponseSchema.parse(await res.json()).error;
}

describe('errorHandler', () => {
  it('responde un AppError con su código y su estado HTTP', async () => {
    const { app } = setup();
    const res = await app.request('/app-error');
    expect(res.status).toBe(409);
    expect(await errorOf(res)).toEqual({
      code: 'INVALID_TRANSITION',
      message: 'counting → submitted no está permitido',
    });
  });

  it('traduce los errores HTTP de Hono a nuestros códigos', async () => {
    const { app } = setup();
    const res = await app.request('/http-error');
    expect(res.status).toBe(401);
    expect((await errorOf(res)).code).toBe('UNAUTHORIZED');
  });

  it('un error inesperado responde INTERNAL_ERROR sin filtrar el detalle, y queda en el log', async () => {
    const { app, logged } = setup();
    const res = await app.request('/crash');
    expect(res.status).toBe(500);
    const error = await errorOf(res);
    expect(error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(error)).not.toContain('+584125550134');
    expect(logged).toHaveBeenCalledOnce();
  });
});

describe('validate', () => {
  it('deja pasar lo que cumple el esquema', async () => {
    const { app } = setup();
    const res = await app.request('/validated', {
      method: 'POST',
      body: JSON.stringify({ amount_cents: 1000 }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ amount_cents: 1000 });
  });

  it('responde VALIDATION_ERROR nombrando el campo, sin repetir el valor', async () => {
    const { app } = setup();
    const res = await app.request('/validated', {
      method: 'POST',
      body: JSON.stringify({ amount_cents: 10.5 }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(res.status).toBe(400);
    const error = await errorOf(res);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toContain('amount_cents');
    expect(error.message).not.toContain('10.5');
  });
});
