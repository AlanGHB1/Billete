import type { AppType } from '@billete/api/app-type';
import { apiErrorResponseSchema } from '@billete/shared';
import Constants from 'expo-constants';
import { hc } from 'hono/client';
import { readSessionToken } from './secureStorage';

/** Puerto de la API en desarrollo (`pnpm --filter api dev`). */
const DEV_API_PORT = 3000;
/** Con conexión irregular, mejor avisar a los 15 s que dejar la pantalla esperando. */
const TIMEOUT_MS = 15_000;

/**
 * Dirección de la API:
 * - `EXPO_PUBLIC_API_URL`, si está (producción, o el túnel de la API en desarrollo);
 * - en desarrollo, la misma computadora que sirve la app en Expo Go, en el puerto 3000;
 * - si no, `null`: la app avisa que falta configurarla.
 */
export function resolveApiUrl({
  envUrl,
  hostUri,
  isDev,
}: {
  envUrl?: string;
  hostUri?: string | null;
  isDev: boolean;
}): string | null {
  if (envUrl) return envUrl.replace(/\/+$/, '');
  if (!isDev || !hostUri) return null;
  const host = hostUri.split(':')[0];
  // Con `--tunnel`, Expo da una dirección pública que no llega a la API: hace falta
  // EXPO_PUBLIC_API_URL con la dirección del túnel de la API.
  if (!host || host.endsWith('.exp.direct')) return null;
  return `http://${host}:${DEV_API_PORT}`;
}

export const API_URL = resolveApiUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  hostUri: Constants.expoConfig?.hostUri,
  isDev: __DEV__,
});

/**
 * Error al hablar con la API. `code` es el de la API (`OTP_INVALID`…) o uno de la app:
 * `offline` (sin conexión o sin respuesta a tiempo), `not_configured` (sin dirección de la API)
 * o `unknown`.
 */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  constructor(
    readonly code: string,
    readonly status: number,
    /** Segundos que pide esperar la API antes de reintentar (`Retry-After`). */
    readonly retryAfterSeconds?: number,
  ) {
    super(code);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
  const retryAfter = Number(response.headers.get('retry-after'));
  return new ApiError(
    body.success ? body.data.error.code : 'unknown',
    response.status,
    Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
  );
}

/**
 * `fetch` de la app: pone el token de sesión, espera como mucho 15 s y convierte cualquier
 * respuesta con error en un `ApiError` con el código de la API (CLAUDE.md §4).
 */
export async function apiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  if (!API_URL) throw new ApiError('not_configured', 0);

  const headers = new Headers(init.headers);
  const token = readSessionToken();
  if (token && !headers.has('authorization')) headers.set('authorization', `Bearer ${token}`);
  if (init.body !== undefined && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  init.signal?.addEventListener('abort', () => controller.abort());
  let response: Response;
  try {
    response = await fetch(input, { ...init, headers, signal: controller.signal });
  } catch {
    throw new ApiError('offline', 0);
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw await toApiError(response);
  return response;
}

/** Dirección completa de una ruta de la API: `apiUrl('/api/auth/get-session')`. */
export function apiUrl(path: string): string {
  return `${API_URL ?? ''}${path}`;
}

/**
 * Cliente tipado de la API (CLAUDE.md §11): `api.v1.countries.$get()`. Solo importa tipos del
 * servidor; nada de la API llega a la app.
 */
export const api = hc<AppType>(API_URL ?? 'http://api-sin-configurar.invalid', { fetch: apiFetch });
