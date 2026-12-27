import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { JobListResponse } from '@billete/shared';
import type { ReactNode } from 'react';
import { setDemoResponse } from '../../../lib/demo';
import { TestProviders } from '../../../test-utils';
import { GuestJobsScreen } from '../../trabajos';
import { useCountryChoice } from '../countries';
import { CountryScreen } from './CountryScreen';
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
  '(guest)/mirar': GuestJobsScreen,
  '(guest)/solo-mirando': GuestSheetScreen,
  'trabajo/[id]/index': () => <WipScreen screenName="Detalle del trabajo" phase={3} />,
  inicio: () => <WipScreen screenName="Inicio" phase={3} />,
};

// Lista de S0a sin sesión (datos de prueba, no la foto de demo): una pública y una privada.
const JOB_ID = '01930000-0000-7000-8000-000000000001';
const JOB_PATH = `/trabajo/${JOB_ID}`;
const GUEST_LIST: JobListResponse = {
  items: [
    {
      locked: false,
      id: JOB_ID,
      title: 'Streamer de Warzone',
      brandName: '[Streamer]',
      category: 'clip',
      imageUrl: null,
      visibility: 'public',
      status: 'active',
      pay: { model: 'per_1k_views', rateCents: 200, currency: 'USD' },
      endsAt: '2026-12-18T15:00:00.000Z',
      daysLeft: 6,
      slotsLeft: 63,
      slotsTotal: 100,
      viewer: null,
    },
    { locked: true, id: '01930000-0000-7000-8000-000000000003', visibility: 'private' },
  ],
  nextCursor: null,
};
const WANT = 'Quiero este: Streamer de Warzone';

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const press = (role: 'button' | 'checkbox', name: string | RegExp) =>
  fireEvent.press(screen.getByRole(role, { name }));

async function phoneAndCode() {
  await fireEvent.changeText(screen.getByLabelText('Tu teléfono'), '412 555 0134');
  await press('button', 'Mandarme el código');
  await screen.findByLabelText('Código que te llegó por mensaje');
  await fireEvent.changeText(screen.getByLabelText('Código que te llegó por mensaje'), '123456');
}

beforeEach(() => {
  useCountryChoice.getState().reset();
  setDemoResponse('/v1/campaigns', GUEST_LIST, { guest: true });
});

/** Abre S0a y espera a que cargue la lista. */
async function openGuestList() {
  const app = await renderApp('/mirar');
  await screen.findByText('Streamer de Warzone');
  return app;
}

describe('Solo mirar (S0a → S0b)', () => {
  it('la lista real sin sesión: la privada sale con candado, sin marca ni pago', async () => {
    await openGuestList();
    expect(screen.getByText('Gana $2 por cada 1.000 vistas')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Campaña privada' })).toBeOnTheScreen();
    expect(
      screen.getByText('Inicia sesión para ver de qué se trata y cuánto paga.'),
    ).toBeOnTheScreen();
  });

  it('tocar la privada también pide la cuenta', async () => {
    const app = await openGuestList();
    await press('button', 'Inicia sesión para verla: Campaña privada');
    await waitFor(() => expect(app.getPathname()).toBe('/solo-mirando'));
    expect(app.getSearchParams()).toMatchObject({
      returnTo: '/trabajo/01930000-0000-7000-8000-000000000003',
    });
  });

  it('tocar un trabajo abre «Solo estás mirando» y ✕ vuelve a la lista', async () => {
    const app = await openGuestList();
    await press('button', WANT);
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
    const app = await openGuestList();
    await press('button', WANT);
    await press('button', 'Crear mi cuenta');
    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    expect(screen.getByLabelText('Después te llevamos a Streamer de Warzone')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Tu nombre'), 'María');
    await fireEvent.changeText(screen.getByLabelText('Tu apellido'), 'Pérez');
    await phoneAndCode();
    await press('button', /^Sí, vivo aquí/);
    await press('checkbox', 'Tengo 18 años o más');
    await press('checkbox', 'Acepto los Términos y la Política de privacidad');
    await press('button', 'Continuar');
    await waitFor(() => expect(app.getPathname()).toBe('/asi-funciona'));

    await press('button', 'Empezar');
    await waitFor(() => expect(app.getPathname()).toBe(JOB_PATH));
  });
});

describe('Entrar y volver al trabajo (S0d)', () => {
  it('al entrar abre el trabajo que tocó', async () => {
    const app = await openGuestList();
    await press('button', WANT);
    await press('button', 'Ya tengo cuenta');
    await waitFor(() => expect(app.getPathname()).toBe('/entrar'));
    expect(screen.getByLabelText('Después te llevamos a Streamer de Warzone')).toBeOnTheScreen();

    await phoneAndCode();
    await press('button', 'Entrar');
    await waitFor(() => expect(app.getPathname()).toBe(JOB_PATH));
  });

  it('«No tengo cuenta» conserva el trabajo al que volver', async () => {
    await renderApp(`/entrar?returnTo=${JOB_PATH}&returnLabel=Streamer%20de%20Warzone`);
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
