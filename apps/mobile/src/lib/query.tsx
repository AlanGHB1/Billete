import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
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

/** Lo guardado en el teléfono vale un día: más viejo ya no es «lo último que cargamos». */
export const PERSIST_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        // Lo guardado tiene que seguir en memoria tanto como en el teléfono.
        gcTime: PERSIST_MAX_AGE_MS,
        // Sin conexión se intenta igual: falla con `OFFLINE` y se ve X1/X3, en vez de quedarse
        // «cargando» en pausa. Al volver la conexión se pide otra vez (`onlineManager`).
        networkMode: 'always',
      },
      // Lo que cambia datos nunca se reintenta solo: lo decide la persona (con la misma
      // `Idempotency-Key`, para no duplicar).
      mutations: { retry: false, networkMode: 'always' },
    },
  });
}

/**
 * Qué se guarda en el teléfono para verlo sin conexión (decisión de Diego, 31/12): trabajos, tu
 * dinero, tus videos y notificaciones. **Nunca** tus datos de cobro ni de identidad (Tus datos,
 * cuentas para cobrar), tu perfil, tus redes ni los chats: el teléfono no los guarda sin cifrar.
 */
const PERSISTED: readonly (readonly [string, string?])[] = [
  ['jobs'],
  ['onboarding', 'countries'],
  ['dinero', 'balance'],
  ['dinero', 'movements'],
  ['dinero', 'pending-earnings'],
  ['dinero', 'payouts'],
  ['notificaciones'],
  ['publicar', 'my-work'],
  ['publicar', 'submissions'],
  ['publicar', 'submission'],
];

export function shouldPersistQuery(query: {
  queryKey: readonly unknown[];
  state: { status: string };
}): boolean {
  if (query.state.status !== 'success') return false;
  const [root, sub] = query.queryKey;
  return PERSISTED.some(([r, s]) => r === root && (s === undefined || s === sub));
}

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'billete.cache',
  throttleTime: 1000,
});

/**
 * TanStack Query no sabe solo, en un teléfono, cuándo la app vuelve del segundo plano ni cuándo
 * vuelve la red: sin esto, Inicio, Trabajos y Mi dinero (que siguen montadas en las pestañas) no
 * se actualizaban nunca. En la web ya lo hace solo.
 */
function connectAppLifecycle() {
  if (Platform.OS === 'web') return () => undefined;
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) => {
      setFocused(state === 'active');
    });
    return () => subscription.remove();
  });
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );
  return () => {
    focusManager.setEventListener(() => undefined);
    onlineManager.setEventListener(() => undefined);
  };
}

/**
 * Caché de datos de la API (TanStack Query) y sesión. Al cambiar de sesión (entrar, salir, o
 * una sesión que caducó) se vacía la caché y lo guardado en el teléfono: lo que veía una persona
 * no se le muestra a otra ni a un invitado. La renovación del token no la vacía.
 *
 * `client` (tests): sin guardar nada en el teléfono.
 */
export function DataProvider({ children, client }: { children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  const status = useSession((s) => s.status);
  const hydrate = useSession((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => connectAppLifecycle(), []);

  // Solo cuando la sesión cambia de verdad: no al montar ni al leer la sesión guardada al abrir
  // (de «cargando» a «dentro»), que es cuando lo guardado en el teléfono sirve. Si al abrir no hay
  // sesión, lo guardado de antes se borra: un invitado nunca ve lo de otra persona. `resetQueries`
  // borra lo que había y vuelve a pedir lo que está en pantalla, ya con la sesión nueva.
  const previousStatus = useRef(status);
  useEffect(() => {
    const previous = previousStatus.current;
    if (previous === status) return;
    previousStatus.current = status;
    if (previous === 'loading' && status === 'signedIn') return;
    queryClient.getMutationCache().clear();
    void persister.removeClient();
    void queryClient.resetQueries();
  }, [queryClient, status]);

  if (client) return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: PERSIST_MAX_AGE_MS,
        // Sube si cambia la forma de lo guardado: lo viejo se descarta en vez de romper.
        buster: '1',
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
