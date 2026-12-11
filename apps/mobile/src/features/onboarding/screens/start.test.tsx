import '../../../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { Stack } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { ROOT_INITIAL_ROUTE } from '../../../lib/navigation';
import { ThemeProvider } from '../../../theme';
import { GuestBrowseScreen } from './GuestBrowseScreen';
import { WelcomeScreen } from './WelcomeScreen';

// La raíz como en app/_layout.tsx (sin los estilos globales, que Jest no carga).
const ROUTES = {
  _layout: {
    default: () => <Stack screenOptions={{ headerShown: false }} />,
    unstable_settings: { initialRouteName: ROOT_INITIAL_ROUTE },
  },
  '(onboarding)/index': WelcomeScreen,
  '(guest)/mirar': GuestBrowseScreen,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => (
      <ThemeProvider initialPreference="light">{children}</ThemeProvider>
    ),
  });
}

describe('Arranque de la app', () => {
  // Así abre Expo Go la app por el túnel: sin «/» al final (pasó en un iPhone el 11/12).
  it('con la dirección de Expo Go sin barra final, abre la Bienvenida', async () => {
    await renderApp('exp://ejemplo.on.expo.app');
    expect(screen.getByText('Gana dinero con tus videos')).toBeTruthy();
    expect(screen).toHavePathname('/');
  });

  it('con «/», abre la Bienvenida', async () => {
    await renderApp('/');
    expect(screen.getByText('Gana dinero con tus videos')).toBeTruthy();
  });

  it('un enlace directo a «/mirar» sigue abriendo la lista de trabajos', async () => {
    await renderApp('/mirar');
    expect(screen.getByText('Trabajos')).toBeTruthy();
    expect(screen).toHavePathname('/mirar');
  });
});
