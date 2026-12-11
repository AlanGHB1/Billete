import type { ThemePref } from '@billete/shared';
import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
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
