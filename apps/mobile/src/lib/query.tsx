import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from './api';
import { useSession } from './session';

/** Errores que no se arreglan reintentando: se muestran en seguida. */
const NO_RETRY = new Set([400, 401, 403, 404, 409, 422]);

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) =>
          !(error instanceof ApiError && NO_RETRY.has(error.status)) && failures < 2,
      },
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
