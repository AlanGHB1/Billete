import '../../../lib/i18n';
import type { ThemePref } from '@billete/shared';
import { describe, expect, it } from '@jest/globals';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { TEST_SESSION_TOKEN } from '../../../test-api';
import { createAppWrapper } from '../../../test-utils';
import { useSessionStore } from '../../auth';
import { WelcomeScreen } from './WelcomeScreen';
import { WipScreen } from './WipScreen';

// Las mismas direcciones que en app/: la Bienvenida en «/» y las tres pantallas a las que lleva.
const ROUTES = {
  '(onboarding)/index': WelcomeScreen,
  '(onboarding)/crear-cuenta': () => <WipScreen screenName="Crear cuenta" task={3} />,
  '(onboarding)/entrar': () => <WipScreen screenName="Entrar" task={3} />,
  '(guest)/mirar': () => <WipScreen screenName="Solo mirar" task={7} />,
  inicio: () => <WipScreen screenName="Inicio" phase={3} />,
};

function renderApp(preference: ThemePref = 'light') {
  return renderRouter(ROUTES, {
    initialUrl: '/',
    wrapper: createAppWrapper(preference),
  });
}

const SAMPLE_ALT = 'Ejemplo de un video en TikTok de @clipsdelnorte con el hashtag #BILLETE';

describe('WelcomeScreen (R1)', () => {
  it('con la sesión abierta no se ve: pasa directo a Inicio', async () => {
    await act(() => useSessionStore.getState().signIn(TEST_SESSION_TOKEN));
    const app = await renderApp();
    expect(app.getPathname()).toBe('/inicio');
    expect(screen.queryByRole('button', { name: 'Crear mi cuenta' })).toBeNull();
  });

  it('muestra la marca, el título, el subtítulo y los tres botones', async () => {
    await renderApp();
    expect(screen.getByLabelText('Billete')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Gana dinero con tus videos' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Sube videos cortos a TikTok o Instagram y te pagamos por las vistas. Es gratis.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Crear mi cuenta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ya tengo cuenta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Solo quiero mirar' })).toBeOnTheScreen();
  });

  it('tiene el botón para cambiar el tema a mano', async () => {
    await renderApp('dark');
    await fireEvent.press(screen.getByRole('button', { name: /^Tema: Oscuro/ }));
    expect(screen.getByRole('button', { name: /^Tema: Claro/ })).toBeOnTheScreen();
  });

  it('describe la imagen de ejemplo y muestra lo que ganó, con formato de dinero', async () => {
    await renderApp();
    expect(screen.getByRole('image', { name: /hashtag #BILLETE/ })).toBeOnTheScreen();
    expect(screen.getByText('+$12.40 por este video')).toBeOnTheScreen();
  });

  it('«Crear mi cuenta» lleva a Crear cuenta', async () => {
    const app = await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Crear mi cuenta' }));
    expect(app.getPathname()).toBe('/crear-cuenta');
    expect(screen.getByRole('header', { name: 'Crear cuenta' })).toBeOnTheScreen();
  });

  it('«Ya tengo cuenta» lleva a Entrar', async () => {
    const app = await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Ya tengo cuenta' }));
    expect(app.getPathname()).toBe('/entrar');
  });

  it('«Solo quiero mirar» lleva a Solo mirar, y «Volver» regresa a la Bienvenida', async () => {
    const app = await renderApp();
    await fireEvent.press(screen.getByRole('button', { name: 'Solo quiero mirar' }));
    expect(app.getPathname()).toBe('/mirar');

    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(app.getPathname()).toBe('/');
  });

  it('se ve en modo oscuro', async () => {
    await renderApp('dark');
    expect(screen.getByRole('header', { name: 'Gana dinero con tus videos' })).toBeOnTheScreen();
  });

  it('mide al menos lo que la pantalla, sin alto fijo, y conserva el rebote', async () => {
    await renderApp();
    const scroll = screen.getByTestId('screen-scroll');
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { height: 700 } } });
    const { contentContainerStyle } = screen.getByTestId('screen-scroll').props as {
      contentContainerStyle: StyleProp<ViewStyle>;
    };
    const style = StyleSheet.flatten(contentContainerStyle);
    expect(style?.minHeight).toBe(700);
    expect(style?.height).toBeUndefined();
    expect(screen.getByTestId('screen-scroll').props.alwaysBounceVertical).toBe(true);
  });

  it('si no cabe, encoge la imagen de ejemplo justo lo que falta, hasta un mínimo', async () => {
    await renderApp();
    const sampleHeight = () =>
      StyleSheet.flatten(
        (screen.getByLabelText(SAMPLE_ALT).props as { style: StyleProp<ViewStyle> }).style,
      )?.height;
    expect(sampleHeight()).toBe(200);

    const scroll = screen.getByTestId('screen-scroll');
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { height: 700 } } });
    // El contenido mide 760: sobran 60 puntos.
    await fireEvent(scroll, 'contentSizeChange', 360, 760);
    expect(sampleHeight()).toBe(140);

    // Con letra muy grande no alcanza: la imagen queda en su mínimo y la pantalla se desplaza.
    await fireEvent(scroll, 'contentSizeChange', 360, 1400);
    expect(sampleHeight()).toBe(96);
  });
});
