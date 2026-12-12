import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { TestProviders } from '../../test-utils';
import { GuestSheetScreen, WipScreen } from '../onboarding';
import { AccessRequestScreen } from './screens/AccessRequestScreen';
import { GuestJobsScreen } from './screens/GuestJobsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { JobDetailScreen } from './screens/JobDetailScreen';
import { JobsScreen } from './screens/JobsScreen';
import { NotificationsScreen } from '../notificaciones';
import { HelpTabPlaceholder, MoneyTabPlaceholder, MyJobPlaceholder } from './screens/Placeholders';
import { TabsLayout } from './screens/TabsLayout';

/** Las mismas rutas que en `app/` (solo tests). Perfil y la Bienvenida son de otras tareas. */
const ROUTES = {
  '(onboarding)/index': () => <WipScreen screenName="Bienvenida" />,
  '(guest)/mirar': GuestJobsScreen,
  '(guest)/solo-mirando': GuestSheetScreen,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/inicio': HomeScreen,
  '(tabs)/trabajos': JobsScreen,
  '(tabs)/mi-dinero': MoneyTabPlaceholder,
  '(tabs)/ayuda': HelpTabPlaceholder,
  'trabajo/[id]/index': JobDetailScreen,
  'trabajo/[id]/pedir-acceso': AccessRequestScreen,
  'trabajo/[id]/mi-trabajo': MyJobPlaceholder,
  'notificaciones/index': NotificationsScreen,
  'perfil/index': () => <WipScreen screenName="Perfil" />,
};

export function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}
