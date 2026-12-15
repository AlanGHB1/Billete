import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './apiClient';

/** Reintentar solo cuando puede servir: sin conexión o un error del servidor, hasta 2 veces. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  if (error instanceof ApiError) return error.code === 'offline' || error.status >= 500;
  return false;
}

/** Datos del servidor en la app (CLAUDE.md §2: TanStack Query). */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: 60_000 },
      // Nada que cree cosas o mueva dinero se repite solo.
      mutations: { retry: false },
    },
  });
}
