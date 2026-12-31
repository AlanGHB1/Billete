import { apiErrorResponseSchema, ERRORS, isErrorCode } from '@billete/shared';
import type { z } from 'zod';
import { API_URL, isDemoMode } from './config';
import { DEMO_DELAY_MS, readDemo } from './demo';
import { getSessionToken, useSession } from './session';

/**
 * Error de una llamada a la API. `code` es el código de `@billete/shared` (o uno nuevo que esta
 * versión de la app no conoce); `OFFLINE` si no se pudo llegar al servidor.
 */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
    this.name = 'ApiError';
  }
}

/** Clave de `locales/es/errors.json` para mostrar a la persona. Nunca el mensaje técnico. */
export function errorMessageKey(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'OFFLINE') return 'errors:offline' as const;
    if (isErrorCode(error.code)) return ERRORS[error.code].userMessageKey;
  }
  return 'errors:unknown' as const;
}

export function isApiError(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}

/**
 * Id para `Idempotency-Key` (CLAUDE.md §4). Uno por intento de la persona, no por reintento.
 * Usa el generador seguro del sistema si existe (`crypto.randomUUID`); si no, uno aleatorio.
 */
export function newIdempotencyKey(): string {
  const secure = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID;
  if (secure) return secure.call((globalThis as { crypto?: object }).crypto);
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-${'89ab'[Math.floor(Math.random() * 4)]}${hex(3)}-${hex(12)}`;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions<T> {
  method?: Method;
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  /** Si se pasa, la respuesta se valida: lo que no encaja es un error, no datos raros. */
  schema?: z.ZodType<T>;
  /**
   * Respuesta en modo demo para lo que no es GET (los GET salen de la foto). Puede lanzar un
   * `ApiError` para simular un error de la API.
   */
  demo?: () => T | Promise<T>;
  /** Para leer cabeceras de la respuesta (p. ej. `set-auth-token` del login). */
  onResponse?: (response: Response) => void | Promise<void>;
}

/** Tiempo máximo de espera de una respuesta. Pasado, cuenta como sin conexión (`OFFLINE`). */
export const REQUEST_TIMEOUT_MS = 15_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function demoRequest<T>(path: string, method: Method, options: RequestOptions<T>) {
  if (DEMO_DELAY_MS > 0) await wait(DEMO_DELAY_MS);
  if (method !== 'GET') {
    if (!options.demo) throw new ApiError('NOT_FOUND', 404);
    return options.demo();
  }
  const guest = getSessionToken() === null;
  const body = readDemo(path, { guest });
  if (body === undefined) {
    throw new ApiError(guest ? 'UNAUTHORIZED' : 'NOT_FOUND', guest ? 401 : 404);
  }
  return (options.schema ? options.schema.parse(body) : body) as T;
}

/**
 * Llama a la API con la sesión (`Authorization: Bearer`). Si la API manda un token renovado
 * (`set-auth-token`), lo guarda. Si responde 401, la sesión ya no vale y se olvida.
 * Sin `EXPO_PUBLIC_API_URL`, responde el modo demo.
 */
export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions<T> = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  if (isDemoMode()) return demoRequest(path, method, options);

  const token = getSessionToken();
  const headers: Record<string, string> = { accept: 'application/json', ...options.headers };
  if (token) headers.authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;

  // Con conexión irregular, mejor avisar a los 15 s que dejar la pantalla esperando (idea de Alan).
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('OFFLINE', 0);
  } finally {
    clearTimeout(timer);
  }

  // Una respuesta que llega tarde no toca otra sesión: si entretanto se cerró la sesión (o se
  // entró con otra), ni la renueva ni la borra.
  const sameSession = () => token !== null && getSessionToken() === token;
  const renewed = response.headers.get('set-auth-token');
  if (renewed && renewed !== token && sameSession()) {
    await useSession.getState().setToken(renewed);
  }
  await options.onResponse?.(response);

  const json = parseJson(await response.text());

  if (!response.ok) {
    const parsed = apiErrorResponseSchema.safeParse(json);
    // Sin el formato de la API (p. ej. una página de error del proxy): por su estado.
    const fallback = response.status >= 500 ? 'SERVICE_UNAVAILABLE' : 'INTERNAL_ERROR';
    const code = parsed.success ? parsed.data.error.code : fallback;
    if (response.status === 401 && sameSession()) await useSession.getState().clear();
    throw new ApiError(code, response.status);
  }
  if (json === INVALID_JSON) throw new ApiError('INTERNAL_ERROR', response.status);
  if (!options.schema) return json as T;
  const result = options.schema.safeParse(json);
  // Lo que no encaja es un error de la API, no datos raros (y no se reintenta).
  if (!result.success) throw new ApiError('INTERNAL_ERROR', response.status);
  return result.data;
}

const INVALID_JSON = Symbol('invalid-json');

/** Una wifi con página de acceso o un proxy pueden responder HTML en vez de JSON. */
function parseJson(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return INVALID_JSON;
  }
}
