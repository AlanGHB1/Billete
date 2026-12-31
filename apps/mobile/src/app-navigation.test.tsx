import './lib/i18n';
import { describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import path from 'path';
import { DEMO_TOKEN, useSession } from './lib/session';

// Las rutas de verdad (app/), con su raíz: Stack.Protected, hojas y recorridos.
jest.mock('../global.css', () => ({}));
jest.setTimeout(60_000);

const APP_DIR = path.join(__dirname, '../app');
const JOB = '00000000-0000-7000-8000-000000000001';

interface NavState {
  routes: { name: string; state?: NavState }[];
}
/** La pila como texto: `(tabs)>inicio`, `trabajo/[id]/index`… */
function stack(): string[] {
  const root = (screen as unknown as { getRouterState(): NavState }).getRouterState();
  const inner = root.routes[0]?.state;
  return (inner?.routes ?? []).map((r) =>
    r.state ? `${r.name}>${r.state.routes.map((c) => c.name).join(',')}` : r.name,
  );
}

async function signUpAndReachR3() {
  useSession.setState({ status: 'signedOut', token: null });
  await renderRouter(APP_DIR, { initialUrl: '/' });
  await act(() => router.push('/crear-cuenta'));
  // Lo que hace R2 al verificar el código: abre la sesión y cambia a R3.
  await act(() => useSession.setState({ status: 'signedIn', token: DEMO_TOKEN }));
  await act(() => router.replace('/asi-funciona'));
}

describe('Navegación con las rutas reales', () => {
  it('al cerrar sesión no queda ninguna pantalla de la cuenta debajo de la Bienvenida', async () => {
    useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
    await renderRouter(APP_DIR, { initialUrl: '/inicio' });
    await act(() => router.push('/perfil'));
    await act(() => router.push('/perfil/cerrar-sesion'));
    const buttons = await screen.findAllByRole('button', { name: 'Cerrar sesión' });
    await fireEvent.press(buttons[buttons.length - 1]!);
    expect(await screen.findByText('Gana dinero con tus videos')).toBeOnTheScreen();
    await waitFor(() => expect(router.canGoBack()).toBe(false));
    expect(stack()).toEqual(['(onboarding)>index']);
  });

  it('«Empezar» en R3 deja Inicio sola: «atrás» no vuelve a la entrada', async () => {
    await signUpAndReachR3();
    await fireEvent.press(await screen.findByRole('button', { name: 'Empezar' }));
    await waitFor(() => expect(screen).toHavePathname('/inicio'));
    expect(stack()).toEqual(['(tabs)>inicio']);
  });

  it('saltar el recorrido desde R3 deja Inicio sola, sin R3 escondida debajo', async () => {
    await signUpAndReachR3();
    await fireEvent.press(await screen.findByRole('button', { name: /Haz el recorrido/ }));
    await waitFor(() => expect(screen).toHavePathname('/trabajos'), { timeout: 20_000 });
    await fireEvent.press(await screen.findByRole('button', { name: /Saltar/ }));
    await waitFor(() => expect(screen).toHavePathname('/inicio'));
    expect(stack()).toEqual(['(tabs)>inicio']);
  });

  it('«Haz el recorrido de este trabajo» desde S3 no abre otra copia del detalle', async () => {
    useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
    await renderRouter(APP_DIR, { initialUrl: '/inicio' });
    await act(() => router.push(`/trabajo/${JOB}`));
    await fireEvent.press(
      await screen.findByRole('button', { name: /Haz el recorrido de este trabajo/ }),
    );
    expect(await screen.findByRole('button', { name: /Siguiente/ })).toBeOnTheScreen();
    expect(stack().filter((name) => name === 'trabajo/[id]/index')).toHaveLength(1);
  });
});

describe('Salidas del retiro con las rutas reales', () => {
  const PAYOUT = '00000000-0000-7000-8000-000000000031';

  it('«Volver al inicio» en S5c cierra la hoja y va a Inicio, sin pantallas repetidas', async () => {
    useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
    await renderRouter(APP_DIR, { initialUrl: '/mi-dinero' });
    await act(() => router.push(`/retirar/listo?id=${PAYOUT}`));
    await fireEvent.press(await screen.findByRole('button', { name: 'Volver al inicio' }));
    await waitFor(() => expect(screen).toHavePathname('/inicio'));
    expect(stack().some((name) => name.startsWith('retirar'))).toBe(false);
    expect(stack().filter((name) => name.startsWith('(tabs)'))).toHaveLength(1);
  });
});
