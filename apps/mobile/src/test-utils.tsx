import type { ThemePref } from '@billete/shared';
import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { Stack } from 'expo-router';
import type { ReactElement, ReactNode } from 'react';
import { useCollapseStackOnSignOut, useSessionStatus } from './features/auth';
import { DataProvider } from './lib/query';
import { ThemeProvider } from './theme';

/** Caché sin reintentos ni datos guardados: cada test empieza de cero. */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
}

/** Tema y datos, como en la app (`app/_layout.tsx`). Solo para tests. */
export function TestProviders({
  children,
  preference = 'light',
}: {
  children: ReactNode;
  preference?: ThemePref;
}) {
  return (
    <ThemeProvider initialPreference={preference}>
      <DataProvider client={createTestQueryClient()}>{children}</DataProvider>
    </ThemeProvider>
  );
}

/** Renderiza dentro del tema y los datos, como en la app. Solo para tests. */
export function renderWithTheme(ui: ReactElement, preference: ThemePref = 'light') {
  return render(<TestProviders preference={preference}>{ui}</TestProviders>);
}

/**
 * Raíz de pruebas que protege las rutas de la cuenta como app/_layout (Stack.Protected):
 * sin sesión, Expo Router las quita y vuelve a la Bienvenida.
 */
export function guardedRootLayout(memberRoutes: readonly string[]) {
  return function GuardedRoot() {
    const status = useSessionStatus();
    useCollapseStackOnSignOut(status);
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={status !== 'signedOut'}>
          {memberRoutes.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
        </Stack.Protected>
      </Stack>
    );
  };
}
