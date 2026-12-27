import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import { AmountScreen } from './AmountScreen';
import { DoneScreen } from './DoneScreen';
import { KycScreen } from './KycScreen';
import { MoneyScreen } from './MoneyScreen';
import { PayoutAccountScreen } from './PayoutAccountScreen';
import { PayoutScreen } from './PayoutScreen';
import { PayoutSettingsScreen } from './PayoutSettingsScreen';
import { WithdrawStartScreen } from './WithdrawStartScreen';

// Solo para tests: las mismas direcciones que en app/. Lo que no es de Mi dinero va de relleno.
const ROUTES = {
  'mi-dinero': MoneyScreen,
  'dinero/retiro/[id]': PayoutScreen,
  'retirar/index': WithdrawStartScreen,
  'retirar/datos': KycScreen,
  'retirar/cuenta': PayoutAccountScreen,
  'retirar/monto': AmountScreen,
  'retirar/listo': DoneScreen,
  'perfil/como-cobro': PayoutSettingsScreen,
  'perfil/mis-datos': () => <Text>Pantalla de Mis datos</Text>,
  inicio: () => <Text>Pantalla de Inicio</Text>,
  trabajos: () => <Text>Pantalla de Trabajos</Text>,
  'ayuda/escribenos': () => <Text>Pantalla de Escríbenos</Text>,
};

/** Con la sesión demo de María (la foto `GET /v1/…`). */
export function renderDinero(initialUrl: string) {
  useSession.setState({ status: 'signedIn', token: 'demo' });
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}
