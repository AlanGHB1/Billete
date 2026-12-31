import '../global.css';
import '../src/lib/i18n';
import { Stack } from 'expo-router';
import { applyPreviewSession } from '../src/dev/webPreview';
import { useCollapseStackOnSignOut, useSessionStatus } from '../src/features/auth';
import { PUBLICAR_SHEETS } from '../src/features/publicar';
import { TourProvider } from '../src/features/recorridos';
import { BlockedBuild } from '../src/lib/BlockedBuild';
import { APP_MODE } from '../src/lib/config';
import { ROOT_INITIAL_ROUTE } from '../src/lib/navigation';
import { DataProvider } from '../src/lib/query';
import { useTourStore } from '../src/lib/tour-store';
import { ThemeProvider, useTheme } from '../src/theme';

// X2 «Algo salió mal» si una pantalla se rompe, en vez de una pantalla en blanco.
export { RootErrorBoundary as ErrorBoundary } from '../src/lib/RootErrorBoundary';

// La app siempre arranca en la entrada, aunque Expo Go la abra con una dirección rara.
export const unstable_settings = { anchor: ROOT_INITIAL_ROUTE };

// TEMPORAL (src/dev): sesión de la vista previa web, antes de leer la guardada.
applyPreviewSession();

/**
 * Pantallas que solo existen con una cuenta abierta. Al cerrar sesión (o si el servidor la
 * anula) Expo Router las quita todas de la pila y vuelve a la Bienvenida: nunca quedan
 * escondidas debajo. Mientras se lee la sesión guardada siguen permitidas, para que un enlace
 * no rebote a la entrada.
 */
const MEMBER_ROUTES = [
  '(tabs)',
  'trabajo/[id]/index',
  'trabajo/[id]/mi-trabajo',
  'trabajo/[id]/chat',
  'video/[id]',
  'video/[id]/revision',
  'dinero/retiro/[id]',
  'notificaciones/index',
  'ayuda/enviado',
  'ayuda/mensajes/[id]',
  'perfil',
  'recorrido/[id]',
] as const;

function RootStack() {
  const { palette } = useTheme();
  const status = useSessionStatus();
  useCollapseStackOnSignOut(status);
  // Durante un recorrido, deslizar para volver (o para bajar una hoja) lo desordenaría: se mueve
  // con sus botones y con «Atrás» de Android, que hace de «Paso anterior».
  const touring = useTourStore((s) => s.tour !== null);
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        gestureEnabled: !touring,
        contentStyle: { backgroundColor: palette.bg },
      }}
    >
      <Stack.Protected guard={status !== 'signedOut'}>
        {MEMBER_ROUTES.map((name) => (
          <Stack.Screen key={name} name={name} />
        ))}
        {/* S2b «Pedir acceso» es una hoja, como S0b y R2f (`modal`, ver decisiones.md). */}
        <Stack.Screen name="trabajo/[id]/pedir-acceso" options={{ presentation: 'modal' }} />
        {/* Hojas de Publicar (S4a, S4b, S4d, S4e, S4f, S4·?): hoja estándar del sistema. */}
        {PUBLICAR_SHEETS.map((name) => (
          <Stack.Screen key={name} name={name} options={{ presentation: 'modal' }} />
        ))}
        {/* Retirar (fase 7): todo el flujo en una hoja, con sus pasos dentro (app/retirar/_layout). */}
        <Stack.Screen name="retirar" options={{ presentation: 'modal' }} />
      </Stack.Protected>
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
