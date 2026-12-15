import type { ThemePref } from '@billete/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { ThemeProvider } from './theme';

/** Renderiza dentro del tema, como en la app. Solo para tests. */
export function renderWithTheme(ui: ReactElement, preference: ThemePref = 'light') {
  return render(<ThemeProvider initialPreference={preference}>{ui}</ThemeProvider>);
}

/**
 * Lo que envuelve la app en `app/_layout.tsx` (datos de la API y tema), con una caché nueva
 * por test y sin reintentos, para que un error se vea al momento. Solo para tests.
 */
export function createAppWrapper(preference: ThemePref = 'light') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
  return function AppWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThemeProvider initialPreference={preference}>{children}</ThemeProvider>
      </QueryClientProvider>
    );
  };
}
