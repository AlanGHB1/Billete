import '../../../lib/i18n';
import type { ConversationListResponse } from '@billete/shared';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, renderRouter, screen, within } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { ApiError } from '../../../lib/api';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { DEMO_TOKEN, useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import { WipScreen } from '../../onboarding';
import * as ayudaApi from '../api';
import { SUPPORT_CONVERSATIONS_LIST_PATH } from '../demo';
import { ContactScreen } from './ContactScreen';
import { ConversationScreen } from './ConversationScreen';
import { HelpScreen } from './HelpScreen';
import { MessageSentScreen } from './MessageSentScreen';

/** La conversación de «Escríbenos» de María en la foto de demo (tema «Mi video»). */
const SUPPORT_ID = '00000000-0000-7000-8000-000000000028';
const CONVERSATION_URL = `/ayuda/mensajes/${SUPPORT_ID}`;

const ROUTES = {
  'ayuda/index': HelpScreen,
  'ayuda/escribenos': ContactScreen,
  'ayuda/enviado': MessageSentScreen,
  'ayuda/mensajes/[id]': ConversationScreen,
  'perfil/index': () => <WipScreen screenName="Perfil" />,
  '(onboarding)/asi-funciona': () => <WipScreen screenName="Así funciona" />,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

/** La conversación de María, cerrada por el equipo. */
function closeSupportConversation() {
  const list = readDemo(SUPPORT_CONVERSATIONS_LIST_PATH, {
    guest: false,
  }) as ConversationListResponse;
  setDemoResponse(SUPPORT_CONVERSATIONS_LIST_PATH, {
    ...list,
    items: list.items.map((item) =>
      item.id === SUPPORT_ID ? { ...item, status: 'closed' as const } : item,
    ),
  });
}

beforeEach(() => {
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
});

// Las llamadas simuladas (`jest.spyOn`) vuelven a ser las de verdad tras cada test.
afterEach(() => {
  jest.restoreAllMocks();
});

describe('Ayuda · Tus mensajes', () => {
  it('lista la conversación con su tema, la respuesta y «Te respondimos»; tocarla la abre', async () => {
    const app = await renderApp('/ayuda');
    expect(await screen.findByRole('header', { name: 'Tus mensajes' })).toBeOnTheScreen();
    const row = screen.getByRole('button', { name: /^Mi video, Te respondimos/ });
    expect(within(row).getByText(/^Equipo de Billete: Hola, María/)).toBeOnTheScreen();

    await fireEvent.press(row);
    expect(app.getPathname()).toBe(CONVERSATION_URL);
  });

  it('sin sesión no aparece', async () => {
    useSession.setState({ status: 'signedOut', token: null });
    await renderApp('/ayuda');
    expect(screen.getByRole('header', { name: 'Ayuda' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Tus mensajes' })).toBeNull();
  });

  it('lo que se envía desde Escríbenos aparece en la lista, esperando respuesta', async () => {
    const app = await renderApp('/ayuda/escribenos');
    await fireEvent.press(screen.getByRole('radio', { name: 'Mi dinero' }));
    await fireEvent.changeText(
      screen.getByLabelText('Cuéntanos qué pasó'),
      'Mi retiro no aparece todavía.',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    await screen.findByRole('header', { name: '¡Mensaje enviado!' });

    await fireEvent.press(screen.getByRole('button', { name: 'Volver a Ayuda' }));
    expect(app.getPathname()).toBe('/ayuda');
    const row = await screen.findByRole('button', { name: /^Mi dinero, Esperando respuesta/ });
    expect(within(row).getByText('Tú: Mi retiro no aparece todavía.')).toBeOnTheScreen();
  });
});

describe('Respuesta de Escríbenos (/ayuda/mensajes/:id)', () => {
  it('muestra quién responde, el tema y los dos mensajes', async () => {
    await renderApp(CONVERSATION_URL);
    expect(screen.getByRole('header', { name: 'Equipo de Billete' })).toBeOnTheScreen();
    expect(await screen.findByText('Sobre: Mi video')).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Tú escribiste: Mi video «Clip con música» no se aceptó/),
    ).toBeOnTheScreen();
    expect(
      screen.getByLabelText(/^Equipo de Billete escribió: Hola, María. Usa el audio original/),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/te responde una persona del equipo en menos de 24 horas/),
    ).toBeOnTheScreen();
  });

  it('contestar: el mensaje aparece, la caja se vacía y la lista queda esperando respuesta', async () => {
    const app = await renderApp('/ayuda');
    await fireEvent.press(await screen.findByRole('button', { name: /^Mi video/ }));
    const input = await screen.findByLabelText('Escribe tu respuesta al equipo');
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();

    await fireEvent.changeText(input, 'Gracias. ¿Y si el audio es mío?');
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));

    expect(
      await screen.findByLabelText(/^Tú escribiste: Gracias. ¿Y si el audio es mío\?/),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Escribe tu respuesta al equipo')).toHaveDisplayValue('');

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    expect(app.getPathname()).toBe('/ayuda');
    expect(
      await screen.findByRole('button', { name: /^Mi video, Esperando respuesta/ }),
    ).toBeOnTheScreen();
  });

  it('cerrada: sin caja para escribir; «Escribir otra vez» abre Escríbenos', async () => {
    closeSupportConversation();
    const app = await renderApp(CONVERSATION_URL);
    expect(await screen.findByText('Esta conversación terminó')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Escribe tu respuesta al equipo')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Escribir otra vez' }));
    expect(app.getPathname()).toBe('/ayuda/escribenos');
  });

  it('si el equipo la cerró mientras escribía: lo dice y quita la caja', async () => {
    jest.spyOn(ayudaApi, 'replyToSupport').mockImplementation(() => {
      closeSupportConversation();
      return Promise.reject(new ApiError('CONVERSATION_CLOSED', 409));
    });
    await renderApp(CONVERSATION_URL);
    await fireEvent.changeText(
      await screen.findByLabelText('Escribe tu respuesta al equipo'),
      '¿Sigues ahí?',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar mensaje' }));

    expect(await screen.findByText('Esta conversación terminó')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Escribe tu respuesta al equipo')).toBeNull();
  });

  it('si los mensajes no cargan: dice qué pasó y deja reintentar', async () => {
    const fetchMessages = jest
      .spyOn(ayudaApi, 'fetchSupportMessages')
      .mockRejectedValueOnce(new ApiError('INTERNAL_ERROR', 500));
    await renderApp(CONVERSATION_URL);
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    expect(screen.queryByLabelText('Escribe tu respuesta al equipo')).toBeNull();

    await fireEvent.press(retry);
    expect(
      await screen.findByLabelText(/^Equipo de Billete escribió: Hola, María/),
    ).toBeOnTheScreen();
    expect(fetchMessages).toHaveBeenCalledTimes(2);
  });
});
