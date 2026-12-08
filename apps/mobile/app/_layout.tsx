import '../global.css';
import '../src/lib/i18n';
import { Stack } from 'expo-router';
import { ThemeProvider, useTheme } from '../src/theme';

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
