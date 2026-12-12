import '../../../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { DEMO_TOKEN, useSession } from '../../../lib/session';
import { TestProviders } from '../../../test-utils';
import { WipScreen } from '../../onboarding';
import { ContactScreen } from './ContactScreen';
import { HelpScreen } from './HelpScreen';
import { MessageSentScreen } from './MessageSentScreen';
import { TourScreen } from './TourScreen';

const ROUTES = {
  'ayuda/index': HelpScreen,
  'ayuda/escribenos': ContactScreen,
  'ayuda/enviado': MessageSentScreen,
  'recorrido/[id]': TourScreen,
  'perfil/index': () => <WipScreen screenName="Perfil" />,
  '(onboarding)/asi-funciona': () => <WipScreen screenName="Así funciona" />,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

describe('Ayuda (S7)', () => {
  it('muestra las 4 preguntas; al tocar una se ve la respuesta y el recorrido', async () => {
    const app = await renderApp('/ayuda');
    expect(screen.getByRole('header', { name: 'Ayuda' })).toBeOnTheScreen();
    const question = screen.getByRole('button', { name: '¿Cuándo me pagan?' });
    expect(screen.getByRole('button', { name: '¿Cómo hago mi primer video?' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: '¿Cómo copio el link de TikTok?' }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: '¿Por qué no se aceptó mi video?' }),
    ).toBeOnTheScreen();
    expect(question).not.toBeExpanded();

    await fireEvent.press(question);
    expect(screen.getByRole('button', { name: '¿Cuándo me pagan?' })).toBeExpanded();
    expect(screen.getByText(/Contamos las vistas de tu video durante 7 días/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Ver el recorrido paso a paso' }));
    expect(app.getPathname()).toBe('/recorrido/cuando-me-pagan');
    expect(screen.getByText('Esta pantalla llega en la fase 9.')).toBeOnTheScreen();
  });

  it('«¿No encuentras tu respuesta?» lleva a Escríbenos', async () => {
    const app = await renderApp('/ayuda');
    await fireEvent.press(screen.getByRole('button', { name: /¿No encuentras tu respuesta\?/ }));
    expect(app.getPathname()).toBe('/ayuda/escribenos');
    expect(screen.getByRole('header', { name: 'Escríbenos' })).toBeOnTheScreen();
  });

  it('con sesión, el avatar abre Perfil', async () => {
    useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
    const app = await renderApp('/ayuda');
    await fireEvent.press(screen.getByRole('button', { name: 'Tu perfil' }));
    expect(app.getPathname()).toBe('/perfil');
  });
});

describe('Escríbenos (S7a) y ¡Mensaje enviado! (S7b)', () => {
  it('sin sesión: dice qué falta, y con todo escrito envía y confirma', async () => {
    const app = await renderApp('/ayuda/escribenos');
    expect(screen.getByRole('button', { name: 'Agregar una captura (opcional)' })).toBeDisabled();

    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));
    expect(screen.getByText('Elige sobre qué es.')).toBeOnTheScreen();
    expect(screen.getByText('Cuéntanos un poco más: al menos 10 letras.')).toBeOnTheScreen();
    expect(screen.getByText(/Revisa el número/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Mi cuenta' }));
    await fireEvent.changeText(
      screen.getByLabelText('Cuéntanos qué pasó'),
      'Cambié de número y no puedo entrar.',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Te respondemos por mensaje al'),
      '+58 412 555 0199',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Enviar' }));

    expect(await screen.findByRole('header', { name: '¡Mensaje enviado!' })).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/ayuda/enviado');
    expect(screen.getByText(/por mensaje al \+58 412/)).toBeOnTheScreen();
  });

  it('con sesión, el número de la cuenta ya viene escrito', async () => {
    useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
    await renderApp('/ayuda/escribenos?topic=money');
    expect(screen.getByRole('radio', { name: 'Mi dinero' })).toBeSelected();
    expect(await screen.findByDisplayValue(/\+58 412/)).toBeOnTheScreen();
  });

  it('«Volver a Ayuda» vuelve a Ayuda', async () => {
    const app = await renderApp('/ayuda/enviado?phone=%2B58%20412');
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a Ayuda' }));
    expect(app.getPathname()).toBe('/ayuda');
  });
});
