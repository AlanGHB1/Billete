import '../global.css';
import '../src/lib/i18n';
import { Stack } from 'expo-router';
import { applyPreviewSession } from '../src/dev/webPreview';
import { PUBLICAR_SHEETS } from '../src/features/publicar';
import { TourProvider } from '../src/features/recorridos';
import { BlockedBuild } from '../src/lib/BlockedBuild';
import { APP_MODE } from '../src/lib/config';
import { ROOT_INITIAL_ROUTE } from '../src/lib/navigation';
import { DataProvider } from '../src/lib/query';
import { ThemeProvider, useTheme } from '../src/theme';

// X2 «Algo salió mal» si una pantalla se rompe, en vez de una pantalla en blanco.
export { RootErrorBoundary as ErrorBoundary } from '../src/lib/RootErrorBoundary';

// La app siempre arranca en la entrada, aunque Expo Go la abra con una dirección rara.
export const unstable_settings = { anchor: ROOT_INITIAL_ROUTE };

// TEMPORAL (src/dev): sesión de la vista previa web, antes de leer la guardada.
applyPreviewSession();

function RootStack() {
  const { palette } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      {/* S2b «Pedir acceso» es una hoja, como S0b y R2f (`modal`, ver decisiones.md). */}
      <Stack.Screen name="trabajo/[id]/pedir-acceso" options={{ presentation: 'modal' }} />
      {/* Hojas de Publicar (S4a, S4b, S4d, S4e, S4f, S4·?): hoja estándar del sistema. */}
      {PUBLICAR_SHEETS.map((name) => (
        <Stack.Screen key={name} name={name} options={{ presentation: 'modal' }} />
      ))}
      {/* Retirar (fase 7): todo el flujo en una hoja, con sus pasos dentro (app/retirar/_layout). */}
      <Stack.Screen name="retirar" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

/** Raíz de la app: tema, idioma, datos de la API, sesión y recorridos. Sentry y PostHog, después. */
export default function RootLayout() {
  // Una app publicada sin dirección de la API no entra en el modo demo (src/lib/config).
  if (APP_MODE === 'blocked') {
    return (
      <ThemeProvider>
        <BlockedBuild />
      </ThemeProvider>
    );
  }
  return (
    <ThemeProvider>
      <DataProvider>
        {/* Recorridos guiados (coach marks) sobre las pantallas reales. */}
        <TourProvider>
          <RootStack />
        </TourProvider>
      </DataProvider>
    </ThemeProvider>
  );
}
