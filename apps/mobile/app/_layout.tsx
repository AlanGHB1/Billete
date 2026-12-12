import '../global.css';
import '../src/lib/i18n';
import { Stack } from 'expo-router';
import { ROOT_INITIAL_ROUTE } from '../src/lib/navigation';
import { DataProvider } from '../src/lib/query';
import { ThemeProvider, useTheme } from '../src/theme';

// La app siempre arranca en la entrada, aunque Expo Go la abra con una dirección rara.
export const unstable_settings = { anchor: ROOT_INITIAL_ROUTE };

function RootStack() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      {/* S2b «Pedir acceso» es una hoja, como S0b y R2f (`modal`, ver decisiones.md). */}
      <Stack.Screen name="trabajo/[id]/pedir-acceso" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

/** Raíz de la app: tema, idioma, datos de la API y sesión. Sentry y PostHog llegan después. */
export default function RootLayout() {
  return (
    <ThemeProvider>
      <DataProvider>
        <RootStack />
      </DataProvider>
    </ThemeProvider>
  );
}
