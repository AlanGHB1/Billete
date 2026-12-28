import '../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { MoneyScreen, PayoutScreen } from '../features/dinero';
import { readDemo, setDemoScenario } from '../lib/demo';
import { DEMO_TOKEN, useSession } from '../lib/session';
import { TestProviders } from '../test-utils';
import { PayoutFailedPreview, PayoutInFlightPreview } from './PayoutScenarioPreview';

// El retiro de María en la foto de demo.
const PAYOUT_ID = '00000000-0000-7000-8000-000000000031';

function renderPreview(initialUrl: string) {
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
  return renderRouter(
    {
      'dev/retiro-en-camino': PayoutInFlightPreview,
      'dev/retiro-fallido': PayoutFailedPreview,
      'dinero/retiro/[id]': PayoutScreen,
      'mi-dinero': MoneyScreen,
      'retirar/cuenta': () => <Text>Pantalla de Cuenta para cobrar</Text>,
      'ayuda/escribenos': () => <Text>Pantalla de Escríbenos</Text>,
      index: () => <Text>Entrada</Text>,
    },
    {
      initialUrl,
      wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
    },
  );
}

describe('escenarios de retiro de la foto de demo', () => {
  it('setDemoScenario pone el escenario y con null vuelve a la foto normal', () => {
    const balance = () => readDemo('/v1/me/balance', { guest: false }) as { notice: string | null };
    expect(balance().notice).toBeNull();
    setDemoScenario('payout_failed');
    expect(balance().notice).toBe('payout_failed');
    setDemoScenario('payout_in_flight');
    expect(balance().notice).toBe('payout_in_flight');
    setDemoScenario(null);
    expect(balance().notice).toBeNull();
  });

  it('sin escenario, el retiro de María abre como llegado (antes faltaba en la foto)', async () => {
    await renderPreview(`/dinero/retiro/${PAYOUT_ID}`);
    expect(await screen.findByText('Tu dinero llegó')).toBeOnTheScreen();
  });

  it('S5·→: Mi dinero con el retiro de María en camino', async () => {
    const app = await renderPreview('/dev/retiro-en-camino');
    expect(await screen.findByText('Tu retiro va en camino')).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/mi-dinero');
    expect(screen.getByText('PayPal lo está procesando')).toBeOnTheScreen();
  });

  it('S5·!: Mi dinero con el retiro devuelto y «Corregir mi correo»', async () => {
    const app = await renderPreview('/dev/retiro-fallido');
    expect(await screen.findByText('Tu retiro no llegó')).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/mi-dinero');
    expect(screen.getByText(/No perdiste nada: te devolvimos los/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Corregir mi correo' }));
    expect(app.getPathname()).toBe('/retirar/cuenta');
  });
});
