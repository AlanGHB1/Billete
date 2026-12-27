import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from './api';
import { useSession } from './session';

/**
 * Reintentar solo cuando puede servir (idea de Alan): sin conexión o un error del servidor
 * (5xx), hasta 2 veces. Un 4xx o una respuesta que no encaja no se arreglan reintentando.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) return false;
  return error instanceof ApiError && (error.code === 'OFFLINE' || error.status >= 500);
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: shouldRetry },
      // Lo que cambia datos nunca se reintenta solo: lo decide la persona (con la misma
      // `Idempotency-Key`, para no duplicar).
      mutations: { retry: false },
    },
  });
}

/**
 * Caché de datos de la API (TanStack Query) y sesión. Al entrar o salir se vacía la caché
 * (la renovación del token no la vacía): lo que veía una persona no se le muestra a otra ni a un invitado.
 */
export function DataProvider({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  const status = useSession((s) => s.status);
  const hydrate = useSession((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Solo cuando la sesión cambia, no al montar. `resetQueries` borra lo que había y vuelve a pedir
  // lo que está en pantalla, ya con la sesión nueva; `clear()` cancelaba en silencio las peticiones
  // en curso y las pantallas se quedaban «cargando» para siempre.
  const previousStatus = useRef(status);
  useEffect(() => {
    if (previousStatus.current === status) return;
    previousStatus.current = status;
    void queryClient.resetQueries();
  }, [queryClient, status]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
