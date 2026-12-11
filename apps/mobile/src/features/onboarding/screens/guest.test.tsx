import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { TestProviders } from '../../../test-utils';
import { useCountryChoice } from '../countries';
import { CountryScreen } from './CountryScreen';
import { GuestBrowseScreen } from './GuestBrowseScreen';
import { GuestSheetScreen } from './GuestSheetScreen';
import { HowItWorksScreen } from './HowItWorksScreen';
import { LoginScreen } from './LoginScreen';
import { SignUpScreen } from './SignUpScreen';
import { WipScreen } from './WipScreen';

// Las mismas direcciones que en app/. Números de ejemplo con 555: nunca reales.
const ROUTES = {
  '(onboarding)/index': () => <WipScreen screenName="Bienvenida" />,
  '(onboarding)/crear-cuenta': SignUpScreen,
  '(onboarding)/entrar': LoginScreen,
  '(onboarding)/pais': CountryScreen,
  '(onboarding)/asi-funciona': HowItWorksScreen,
  '(guest)/mirar': GuestBrowseScreen,
  '(guest)/solo-mirando': GuestSheetScreen,
  'trabajo/[id]': () => <WipScreen screenName="Detalle del trabajo" phase={3} />,
  inicio: () => <WipScreen screenName="Inicio" phase={3} />,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const press = (role: 'button' | 'checkbox', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

async function phoneAndCode() {
  await fireEvent.changeText(screen.getByLabelText('Tu teléfono'), '412 555 0134');
  await press('button', 'Mandarme el código');
  await screen.findByLabelText('Código que te llegó por mensaje');
  await fireEvent.changeText(screen.getByLabelText('Código que te llegó por mensaje'), '123456');
}

beforeEach(() => {
  useCountryChoice.getState().reset();
});

describe('Solo mirar (S0a → S0b)', () => {
  it('tocar un trabajo abre «Solo estás mirando» y ✕ vuelve a la lista', async () => {
    const app = await renderApp('/mirar');
    await press('button', 'Quiero este');
    await waitFor(() => expect(app.getPathname()).toBe('/solo-mirando'));
    expect(screen.getByRole('header', { name: 'Crea tu cuenta para continuar' })).toBeOnTheScreen();
    expect(
      screen.getByText('Solo te pedimos tu número de teléfono. Tarda 1 minuto.'),
    ).toBeOnTheScreen();

    await press('button', 'Cerrar');
    await waitFor(() => expect(app.getPathname()).toBe('/mirar'));
  });
});

describe('Crear cuenta y volver al trabajo (S0c)', () => {
  it('muestra a dónde vuelve y, tras «Así funciona», abre ese trabajo', async () => {
    const app = await renderApp('/mirar');
    await press('button', 'Quiero este');
    await press('button', 'Crear mi cuenta');
    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    expect(screen.getByLabelText('Después te llevamos a Streamer de Warzone')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Tu nombre'), 'María');
    await fireEvent.changeText(screen.getByLabelText('Tu apellido'), 'Pérez');
    await phoneAndCode();
    await press('button', 'Sí, vivo aquí');
    await press('checkbox', 'Tengo 18 años o más');
    await press('checkbox', 'Acepto los Términos y la Política de privacidad');
    await press('button', 'Continuar');
    await waitFor(() => expect(app.getPathname()).toBe('/asi-funciona'));

    await press('button', 'Empezar');
    await waitFor(() => expect(app.getPathname()).toBe('/trabajo/ejemplo'));
  });
});

describe('Entrar y volver al trabajo (S0d)', () => {
  it('al entrar abre el trabajo que tocó', async () => {
    const app = await renderApp('/mirar');
    await press('button', 'Quiero este');
    await press('button', 'Ya tengo cuenta');
    await waitFor(() => expect(app.getPathname()).toBe('/entrar'));
    expect(screen.getByLabelText('Después te llevamos a Streamer de Warzone')).toBeOnTheScreen();

    await phoneAndCode();
    await press('button', 'Entrar');
    await waitFor(() => expect(app.getPathname()).toBe('/trabajo/ejemplo'));
  });

  it('«No tengo cuenta» conserva el trabajo al que volver', async () => {
    await renderApp('/entrar?returnTo=/trabajo/ejemplo&returnLabel=Streamer%20de%20Warzone');
    await press('button', 'No tengo cuenta · Crear una');
    expect(screen.getByLabelText('Después te llevamos a Streamer de Warzone')).toBeOnTheScreen();
  });
});

describe('seguridad del destino', () => {
  it('un destino que no es de la app se ignora', async () => {
    const app = await renderApp('/entrar?returnTo=https://otra.web&returnLabel=Premio');
    expect(screen.queryByLabelText(/Después te llevamos a/)).toBeNull();
    await phoneAndCode();
    await press('button', 'Entrar');
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });

  it('«Así funciona» tampoco sigue un destino de fuera', async () => {
    const app = await renderApp('/asi-funciona?returnTo=//otra.web');
    await press('button', 'Empezar');
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });
});
