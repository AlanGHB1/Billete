import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { setDemoResponse } from '../../../lib/demo';
import { DEMO_TOKEN, useSession } from '../../../lib/session';
import { guardedRootLayout, TestProviders } from '../../../test-utils';
import { WipScreen } from '../../onboarding';
import { DeleteAccountScreen } from './DeleteAccountScreen';
import { MyDataScreen } from './MyDataScreen';
import { NotificationSettingsScreen } from './NotificationSettingsScreen';
import { ProfileScreen } from './ProfileScreen';
import { SignOutScreen } from './SignOutScreen';
import { TermsAcceptedScreen } from './TermsAcceptedScreen';
import { TextSizeScreen } from './TextSizeScreen';
import { ThemeScreen } from './ThemeScreen';

// Las mismas direcciones que en app/ (sin las hojas, que en los tests son pantallas normales).
const ROUTES = {
  _layout: {
    default: guardedRootLayout(['perfil/index', 'perfil/cerrar-sesion', 'perfil/borrar-cuenta']),
    unstable_settings: { anchor: '(onboarding)' },
  },
  '(onboarding)/index': () => <WipScreen screenName="Bienvenida" />,
  'perfil/index': ProfileScreen,
  'perfil/mis-datos': MyDataScreen,
  'perfil/terminos': TermsAcceptedScreen,
  'perfil/borrar-cuenta': DeleteAccountScreen,
  'perfil/cerrar-sesion': SignOutScreen,
  'perfil/notificaciones': NotificationSettingsScreen,
  'perfil/tamano-letra': TextSizeScreen,
  'perfil/tema': ThemeScreen,
  'perfil/como-cobro': () => <WipScreen screenName="Cómo cobro" phase={7} />,
  'perfil/redes': () => <WipScreen screenName="Mis redes" phase={4} />,
  'ayuda/index': () => <WipScreen screenName="Ayuda" />,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const option = (name: RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  // María, la usuaria demo, con sesión (modo demo: sin EXPO_PUBLIC_API_URL).
  useSession.setState({ status: 'signedIn', token: DEMO_TOKEN });
});

describe('Perfil (S6)', () => {
  it('muestra el nombre y todas las opciones, con Tema incluido', async () => {
    await renderApp('/perfil');
    expect(await screen.findByRole('header', { name: 'María González' })).toBeOnTheScreen();
    for (const name of [
      /^Mis datos/,
      /^Cómo cobro/,
      /^Mis redes/,
      /^Notificaciones/,
      /^Tamaño de letra/,
      /^Tema/,
      /^Ayuda/,
      /^Términos y privacidad/,
    ]) {
      expect(option(name)).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeOnTheScreen();
  });

  it('cada opción lleva a su pantalla', async () => {
    const app = await renderApp('/perfil');
    await fireEvent.press(option(/^Mis datos/));
    expect(app.getPathname()).toBe('/perfil/mis-datos');
    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));

    await fireEvent.press(option(/^Cómo cobro/));
    expect(app.getPathname()).toBe('/perfil/como-cobro');
    expect(screen.getByText('Esta pantalla llega en la fase 7.')).toBeOnTheScreen();
  });
});

describe('Tema', () => {
  it('elegir «Oscuro» lo guarda en el teléfono y Perfil lo muestra', async () => {
    await renderApp('/perfil');
    // Los tests empiezan en claro (TestProviders).
    expect(option(/^Tema\. Claro/)).toBeOnTheScreen();
    await fireEvent.press(option(/^Tema/));

    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Como el teléfono' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked();
    expect(await SecureStore.getItemAsync('billete.theme')).toBe('dark');

    await fireEvent.press(screen.getByRole('button', { name: 'Atrás' }));
    expect(option(/^Tema\. Oscuro/)).toBeOnTheScreen();
  });
});

describe('Tamaño de letra (S6h)', () => {
  it('por defecto sigue al teléfono; al apagarlo se elige un tamaño y se guarda', async () => {
    await renderApp('/perfil/tamano-letra');
    const followPhone = screen.getByRole('switch', { name: 'Igual que en mi teléfono' });
    expect(followPhone).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Muy grande' })).toBeDisabled();

    await fireEvent.press(followPhone);
    expect(screen.getByRole('radio', { name: 'Normal' })).toBeChecked();
    expect(await SecureStore.getItemAsync('billete.fontScale')).toBe('normal');

    await fireEvent.press(screen.getByRole('radio', { name: 'Muy grande' }));
    expect(screen.getByRole('radio', { name: 'Muy grande' })).toBeChecked();
    expect(await SecureStore.getItemAsync('billete.fontScale')).toBe('xlarge');
    expect(screen.getByText('Gana $2.00 por cada 1.000 vistas')).toBeOnTheScreen();
  });
});

describe('¿Cerrar sesión? (S6f)', () => {
  it('enseña el número enmascarado y «Seguir con mi sesión» vuelve a Perfil', async () => {
    const app = await renderApp('/perfil');
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(app.getPathname()).toBe('/perfil/cerrar-sesion');
    expect(
      await screen.findByText(/te mandamos un código por mensaje al \+58 412 ••• 0134/),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Seguir con mi sesión' }));
    expect(app.getPathname()).toBe('/perfil');
    expect(useSession.getState().status).toBe('signedIn');
  });

  it('«Cerrar sesión» olvida la sesión y vuelve a la Bienvenida', async () => {
    const app = await renderApp('/perfil/cerrar-sesion');
    const buttons = screen.getAllByRole('button', { name: 'Cerrar sesión' });
    await fireEvent.press(buttons[buttons.length - 1]!);
    await screen.findByText('Bienvenida');
    expect(app.getPathname()).toBe('/');
    expect(useSession.getState().status).toBe('signedOut');
    // Nada de la cuenta queda debajo: «atrás» no vuelve a Perfil.
    await waitFor(() => expect(router.canGoBack()).toBe(false));
  });
});

describe('Notificaciones (S6g)', () => {
  it('trae los valores por defecto y un interruptor se guarda al tocarlo', async () => {
    await renderApp('/perfil/notificaciones');
    const money = await screen.findByRole('switch', { name: 'Mi dinero' });
    expect(money).toBeChecked();
    const news = screen.getByRole('switch', { name: 'Novedades de Billete' });
    expect(news).not.toBeChecked();

    await fireEvent.press(news);
    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'Novedades de Billete' })).toBeChecked(),
    );
    expect(screen.queryByText('No pudimos guardar el cambio. Inténtalo otra vez.')).toBeNull();
  });
});

describe('Mis datos (S6a)', () => {
  it('parte el nombre en dos, guarda el cambio y lo confirma', async () => {
    await renderApp('/perfil/mis-datos');
    const firstName = await screen.findByLabelText('Tu nombre');
    expect(firstName).toHaveDisplayValue('María');
    expect(screen.getByLabelText('Tu apellido')).toHaveDisplayValue('González');
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('+58 412 5550134');
    // Sus datos para cobrar, como los dio en su primer retiro (el documento, enmascarado).
    expect(await screen.findByText('María José González')).toBeOnTheScreen();
    expect(screen.getByText('•••••553')).toBeOnTheScreen();

    await fireEvent.changeText(firstName, 'María José');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('Guardamos tus cambios.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Tu nombre')).toHaveDisplayValue('María José');
  });

  it('un nombre vacío no se guarda y dice qué falta', async () => {
    await renderApp('/perfil/mis-datos');
    await fireEvent.changeText(await screen.findByLabelText('Tu nombre'), '   ');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('Escribe tu nombre.')).toBeOnTheScreen();
  });
});

describe('Borrar mi cuenta (S6e)', () => {
  const check = {
    currency: 'USD',
    availableCents: 0,
    pendingCents: 0,
    hasMoney: false,
    blockedBy: null,
    canDelete: true,
  };

  it('con dinero, avisa cuánto queda y lo primero es retirarlo', async () => {
    await renderApp('/perfil/borrar-cuenta');
    expect(await screen.findByText('$12.50')).toBeOnTheScreen();
    expect(screen.getByText(/Tienes \$10\.20 en camino/)).toBeOnTheScreen();
    expect(screen.getByText(/Retíralo antes/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Primero retirar mi dinero' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Borrar mi cuenta' })).toBeEnabled();
  });

  it('con un retiro en camino no deja borrar', async () => {
    setDemoResponse('/v1/me/deletion', {
      ...check,
      availableCents: 500,
      hasMoney: true,
      blockedBy: 'payout_in_flight',
      canDelete: false,
    });
    await renderApp('/perfil/borrar-cuenta');
    expect(await screen.findByText(/Tienes un retiro en camino/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Borrar mi cuenta' })).toBeDisabled();
  });

  it('si el dinero cambió desde el aviso, no borra y enseña el nuevo', async () => {
    const app = await renderApp('/perfil/borrar-cuenta');
    const remove = await screen.findByRole('button', { name: 'Borrar mi cuenta' });
    // Mientras miraba el aviso le llegó un pago: la API responde ACCOUNT_BALANCE_CHANGED.
    setDemoResponse('/v1/me/deletion', {
      ...check,
      availableCents: 3000,
      pendingCents: 1020,
      hasMoney: true,
    });
    await fireEvent.press(remove);
    expect(await screen.findByText('$30.00')).toBeOnTheScreen();
    expect(screen.getByText(/^Tu dinero cambió\./)).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/perfil/borrar-cuenta');
    expect(useSession.getState().status).toBe('signedIn');
  });

  it('sin dinero, borra la cuenta, olvida la sesión y vuelve a la Bienvenida', async () => {
    setDemoResponse('/v1/me/deletion', check);
    const app = await renderApp('/perfil/borrar-cuenta');
    const remove = await screen.findByRole('button', { name: 'Borrar mi cuenta' });
    expect(screen.getByRole('button', { name: 'Seguir con mi cuenta' })).toBeOnTheScreen();
    await fireEvent.press(remove);
    await screen.findByText('Bienvenida');
    expect(app.getPathname()).toBe('/');
    expect(useSession.getState().status).toBe('signedOut');
  });
});

describe('Términos y privacidad (S6d)', () => {
  it('dice cuándo los aceptó y qué versión', async () => {
    await renderApp('/perfil/terminos');
    expect(
      await screen.findByText('Los aceptaste el 12 de noviembre de 2026. Aquí los tienes siempre.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Versión 2026-12-demo')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Leer los Términos completos' })).toBeOnTheScreen();
    expect(
      screen.getByText('Cuando quieras, desde Perfil › Mis datos. Borramos tus datos.'),
    ).toBeOnTheScreen();
  });
});
