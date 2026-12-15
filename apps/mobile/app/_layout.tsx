import '../global.css';
import '../src/lib/i18n';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ROOT_INITIAL_ROUTE } from '../src/lib/navigation';
import { createQueryClient } from '../src/lib/queryClient';
import { ThemeProvider, useTheme } from '../src/theme';

// La app siempre arranca en la entrada, aunque Expo Go la abra con una dirección rara.
export const unstable_settings = { anchor: ROOT_INITIAL_ROUTE };

function RootStack() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }} />
  );
}

/** Raíz de la app: datos del servidor (TanStack Query), tema e idioma. Sentry y PostHog se suman en sus fases. */
export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RootStack />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
