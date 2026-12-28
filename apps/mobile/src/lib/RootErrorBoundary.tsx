import type { ErrorBoundaryProps } from 'expo-router';
import { ThemeProvider } from '../theme';
import { ErrorScreen } from '../ui';

/**
 * Si una pantalla se rompe (un error al dibujarla), en vez de una pantalla en blanco sale X2
 * «Algo salió mal» con «Reintentar», que la vuelve a dibujar. Va en `app/_layout.tsx`, así cubre
 * toda la app. Sin «escríbenos»: con la app rota, mejor no navegar a otra pantalla.
 *
 * Reemplaza al layout raíz, así que trae su propio tema. El detalle del error no se enseña ni se
 * guarda aquí (Sentry llegará después, sin datos personales).
 */
export function RootErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <ThemeProvider>
      <ErrorScreen onRetry={() => void retry()} />
    </ThemeProvider>
  );
}
