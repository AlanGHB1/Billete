import '../global.css';
import '../src/lib/i18n';
import { Stack } from 'expo-router';
import { ROOT_INITIAL_ROUTE } from '../src/lib/navigation';
import { ThemeProvider, useTheme } from '../src/theme';

// La app siempre arranca en la entrada, aunque Expo Go la abra con una dirección rara.
export const unstable_settings = { initialRouteName: ROOT_INITIAL_ROUTE };

function RootStack() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }} />
  );
}

/** Raíz de la app: tema e idioma. Query, sesión, Sentry y PostHog se suman en sus fases. */
export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootStack />
    </ThemeProvider>
  );
}
