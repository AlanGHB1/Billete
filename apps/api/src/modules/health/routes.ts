import { Hono } from 'hono';
import type { AppEnv } from '../../types';

/**
 * `GET /health`: la API está viva. Lo usa Railway para saber si el servicio arrancó.
 * Cuando haya base de datos (Fase 2) se suma `GET /health/ready`, que también la revisa.
 */
export const healthRoutes = new Hono<AppEnv>().get('/', (c) => c.json({ status: 'ok' as const }));
