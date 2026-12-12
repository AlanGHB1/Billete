import type { Notification } from '@billete/shared';
import { renderRouter } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import { NotificationsScreen } from './NotificationsScreen';

// Solo para tests: las mismas direcciones que en app/. Lo que no es de Notificaciones va de relleno.
const ROUTES = {
  inicio: () => <Text>Pantalla de Inicio</Text>,
  'notificaciones/index': NotificationsScreen,
  'perfil/notificaciones': () => <Text>Pantalla de Ajustes de notificaciones</Text>,
  'mi-dinero': () => <Text>Pantalla de Mi dinero</Text>,
  'trabajo/[id]/mi-trabajo': () => <Text>Pantalla de Mi trabajo</Text>,
  'trabajo/[id]/chat': () => <Text>Pantalla del chat</Text>,
  'video/[id]': () => <Text>Pantalla del video</Text>,
};

/** Con la sesión demo de María (la foto `GET /v1/…`). */
export function renderNotificaciones(initialUrl: string) {
  useSession.setState({ status: 'signedIn', token: 'demo' });
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

let nextId = 0x100;

/** Una notificación como la manda la API (por defecto, «Tu video fue aceptado» sin leer). */
export function notificationOf(overrides: Partial<Notification> = {}): Notification {
  nextId += 1;
  const isNew = overrides.isNew ?? true;
  return {
    id: `00000000-0000-7000-8000-${nextId.toString(16).padStart(12, '0')}`,
    type: 'submission_accepted',
    category: 'videos',
    titleKey: 'notifications:types.submission_accepted.title',
    params: { campaignTitle: 'Streamer de Warzone' },
    deepLink: '/trabajo/00000000-0000-7000-8000-000000000001/mi-trabajo',
    isNew,
    readAt: isNew ? null : '2026-12-01T10:00:00.000Z',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export const pageOf = (items: Notification[], nextCursor: string | null = null) => ({
  items,
  nextCursor,
});
