import '../../../lib/i18n';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import type { ReactNode } from 'react';
import { TestProviders } from '../../../test-utils';
import { useSession } from '../../../lib/session';
import { ApiError } from '../../../lib/api';
import * as authApi from '../../auth/api';
import { useCountryChoice } from '../countries';
import { CountryScreen } from './CountryScreen';
import { HowItWorksScreen } from './HowItWorksScreen';
import { LoginScreen } from './LoginScreen';
import { RecoverConfirmScreen } from './RecoverConfirmScreen';
import { RecoverScreen } from './RecoverScreen';
import { SignUpScreen } from './SignUpScreen';
import { TermsScreen } from './TermsScreen';
import { WipScreen } from './WipScreen';

// Las mismas direcciones que en app/. Números de ejemplo con 555: nunca reales.
const ROUTES = {
  '(onboarding)/index': () => <WipScreen screenName="Bienvenida" />,
  '(onboarding)/crear-cuenta': SignUpScreen,
  '(onboarding)/entrar': LoginScreen,
  '(onboarding)/terminos': TermsScreen,
  '(onboarding)/pais': CountryScreen,
  '(onboarding)/asi-funciona': HowItWorksScreen,
  '(onboarding)/recuperar/index': RecoverScreen,
  '(onboarding)/recuperar/confirmar': RecoverConfirmScreen,
  'ayuda/escribenos': () => <WipScreen screenName="Escríbenos" phase={8} />,
  inicio: () => <WipScreen screenName="Inicio" phase={3} />,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>,
  });
}

const press = (role: 'button' | 'link' | 'checkbox' | 'radio', name: string | RegExp) =>
  fireEvent.press(screen.getByRole(role, { name }));

async function typePhone(value: string) {
  await fireEvent.changeText(screen.getByLabelText('Tu teléfono'), value);
}

async function typeCode(value: string) {
  await fireEvent.changeText(screen.getByLabelText('Código que te llegó por mensaje'), value);
}

/**
 * Lo que hace «Listo» en la hoja de país (R2f). Sin navegar: en estos tests, ir a la hoja y
 * volver monta la pantalla de nuevo y se pierde lo escrito; en el teléfono, la pantalla de
 * abajo sigue viva.
 */
async function chooseCountry(code: string) {
  await act(() => useCountryChoice.getState().confirm(code));
}

beforeEach(() => {
  useCountryChoice.getState().reset();
});

describe('Crear cuenta (R2)', () => {
  async function fillName() {
    await fireEvent.changeText(screen.getByLabelText('Tu nombre'), 'María');
    await fireEvent.changeText(screen.getByLabelText('Tu apellido'), 'Pérez');
  }

  it('«Mandarme el código» se enciende solo con un número válido', async () => {
    await renderApp('/crear-cuenta');
    expect(screen.getByRole('button', { name: 'Mandarme el código' })).toBeDisabled();
    await typePhone('412 555');
    expect(screen.getByRole('button', { name: 'Mandarme el código' })).toBeDisabled();
    await typePhone('412 555 0134');
    expect(screen.getByRole('button', { name: 'Mandarme el código' })).toBeEnabled();
  });

  it('deduce el país por el número y pide confirmarlo', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('+1 202 555 0134');
    expect(screen.getByText('¿Vives en Estados Unidos?')).toBeOnTheScreen();
    await press('button', /^Sí, vivo aquí/);
    expect(screen.getByText('Vives en Estados Unidos')).toBeOnTheScreen();
  });

  it('un país donde no estamos muestra el aviso y no deja seguir', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('+57 301 555 0134');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Todavía no estamos en tu país. Te avisaremos.',
    );
    expect(screen.queryByRole('button', { name: /^Sí, vivo aquí/ })).toBeNull();
  });

  it('«Continuar» se enciende solo con todo completo y lleva a «Así funciona»', async () => {
    const app = await renderApp('/crear-cuenta');
    const continueButton = () => screen.getByRole('button', { name: 'Continuar' });
    expect(screen.getByText('Marca las dos casillas para seguir.')).toBeOnTheScreen();

    await fillName();
    await typePhone('412 555 0134');
    await press('button', /^Sí, vivo aquí/);
    await press('radio', 'SMS');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    expect(
      screen.getByText('Te lo mandamos por SMS. Puede tardar unos segundos.'),
    ).toBeOnTheScreen();
    await typeCode('123456');
    await press('checkbox', 'Tengo 18 años o más');
    expect(continueButton()).toBeDisabled();

    await press('checkbox', 'Acepto los Términos y la Política de privacidad');
    expect(screen.queryByText('Marca las dos casillas para seguir.')).toBeNull();
    expect(continueButton()).toBeEnabled();

    await fireEvent.press(continueButton());
    await waitFor(() => expect(app.getPathname()).toBe('/asi-funciona'));
    expect(screen.getByRole('header', { name: 'Así funciona' })).toBeOnTheScreen();
  });

  it('cambiar el número después de pedir el código obliga a pedirlo otra vez', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typePhone('412 555 0135');
    expect(screen.getByRole('button', { name: 'Mandarme el código' })).toBeEnabled();
    expect(screen.queryByLabelText('Código que te llegó por mensaje')).toBeNull();
  });

  it('el aviso dice por dónde salió el código, aunque después se marque otro canal', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    const sentByWhatsApp = 'Te lo mandamos por WhatsApp. Puede tardar unos segundos.';
    expect(screen.getByText(sentByWhatsApp)).toBeOnTheScreen();
    await press('radio', 'SMS');
    expect(screen.getByText(sentByWhatsApp)).toBeOnTheScreen();
  });

  it('confirmar un país y luego escribir un número de otro vuelve a preguntar', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', /^Sí, vivo aquí/);
    expect(screen.getByText('Vives en Venezuela')).toBeOnTheScreen();
    // Otro número del mismo país: la confirmación sigue.
    await typePhone('412 555 0135');
    expect(screen.getByText('Vives en Venezuela')).toBeOnTheScreen();
    // Un número de España: la confirmación ya no vale, y allí todavía no estamos.
    await typePhone('+34 612 55 50 13');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Todavía no estamos en tu país. Te avisaremos.',
    );
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  it('«Sí, vivo aquí» confirma el país que muestra la tarjeta', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('+58 412 555 0134');
    expect(screen.getByText('¿Vives en Venezuela?')).toBeOnTheScreen();
    await chooseCountry('US');
    expect(screen.getByText('Vives en Estados Unidos')).toBeOnTheScreen();
    await press('button', /^Sí, vivo aquí/);
    expect(screen.getByText('Vives en Estados Unidos')).toBeOnTheScreen();
  });

  it('«No, cambiar» abre la hoja de país y «Listo» vuelve con el país elegido', async () => {
    const app = await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', /^No, cambiar/);
    await waitFor(() => expect(app.getPathname()).toBe('/pais'));
    expect(screen.getByRole('header', { name: '¿En qué país vives?' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Venezuela, prefijo +58' })).toBeChecked();
    expect(screen.getByText('Binance')).toBeOnTheScreen();

    await press('radio', 'Estados Unidos, prefijo +1');
    expect(screen.getByText('Cómo cobras en Estados Unidos')).toBeOnTheScreen();
    expect(screen.queryByText('Binance')).toBeNull();
    await press('button', 'Listo');

    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    // El prefijo cambia y el número se lee como de ese país.
    expect(
      screen.getByRole('button', { name: 'Prefijo +1, Estados Unidos. Cambiar país' }),
    ).toBeOnTheScreen();
    await typePhone('202 555 0134');
    expect(screen.getByText('Vives en Estados Unidos')).toBeOnTheScreen();
  });

  it('la hoja de país lista todos los países y busca por nombre o prefijo', async () => {
    await renderApp('/crear-cuenta');
    await press('button', 'Prefijo +58, Venezuela. Cambiar país');
    expect(screen.getByText('Ya estamos aquí')).toBeOnTheScreen();
    expect(screen.getByText('Todos los países')).toBeOnTheScreen();

    const search = () => screen.getByLabelText('Buscar país');
    await fireEvent.changeText(search(), 'peru');
    expect(screen.getByRole('radio', { name: 'Perú, prefijo +51' })).toBeOnTheScreen();
    await fireEvent.changeText(search(), '+34');
    expect(screen.getByRole('radio', { name: 'España, prefijo +34' })).toBeOnTheScreen();
    await fireEvent.changeText(search(), 'zzzz');
    expect(
      screen.getByText('No encontramos ningún país con ese nombre o prefijo.'),
    ).toBeOnTheScreen();
  });

  it('elegir un país donde aún no estamos cambia el prefijo pero no deja crear la cuenta', async () => {
    const app = await renderApp('/crear-cuenta');
    await press('button', 'Prefijo +58, Venezuela. Cambiar país');
    await fireEvent.changeText(screen.getByLabelText('Buscar país'), 'España');
    await press('radio', 'España, prefijo +34');
    expect(screen.getByText(/Todavía no estamos en España/)).toBeOnTheScreen();
    await press('button', 'Listo');

    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    expect(
      screen.getByRole('button', { name: 'Prefijo +34, España. Cambiar país' }),
    ).toBeOnTheScreen();
    await typePhone('612 55 50 13');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Todavía no estamos en tu país. Te avisaremos.',
    );
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  it('el enlace «Términos» abre el resumen y «Entendido» vuelve', async () => {
    const app = await renderApp('/crear-cuenta');
    await fireEvent.press(screen.getByText('Términos'));
    await waitFor(() => expect(app.getPathname()).toBe('/terminos'));
    expect(screen.getByText('Tienes 18 años o más')).toBeOnTheScreen();
    expect(screen.getByText('No vendemos tus datos')).toBeOnTheScreen();
    await press('button', 'Entendido');
    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
  });

  it('llega con el número ya escrito si viene de Entrar', async () => {
    await renderApp('/crear-cuenta?phone=4125550134');
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('4125550134');
  });
});

describe('Entrar (R2b)', () => {
  it('«Entrar» se enciende con número válido y los 6 dígitos, y lleva a Inicio', async () => {
    const app = await renderApp('/entrar');
    const enter = () => screen.getByRole('button', { name: 'Entrar' });
    expect(enter()).toBeDisabled();

    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('12345');
    expect(enter()).toBeDisabled();
    await typeCode('123456');
    expect(enter()).toBeEnabled();

    await fireEvent.press(enter());
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });

  it('el código vale solo para el número al que se mandó, también si cambia el país', async () => {
    await renderApp('/entrar');
    await typePhone('212 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('123456');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();

    // El mismo texto ahora es un número de Estados Unidos: hay que pedir otro código.
    await chooseCountry('US');
    expect(screen.queryByLabelText('Código que te llegó por mensaje')).toBeNull();
    expect(screen.getByRole('button', { name: 'Mandarme el código' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();

    // De vuelta al número de antes, el código que llegó sigue valiendo.
    await chooseCountry('VE');
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('«No tengo cuenta · Crear una» lleva a Crear cuenta con el número escrito', async () => {
    const app = await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'No tengo cuenta · Crear una');
    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('412 555 0134');
  });

  it('«¿Cambiaste de número?» aparece con el código y lleva a recuperar la cuenta', async () => {
    const app = await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await press('link', /Cambiaste de número/);
    await waitFor(() => expect(app.getPathname()).toBe('/recuperar'));
    expect(screen.getByRole('header', { name: '¿Cambiaste de número?' })).toBeOnTheScreen();
  });

  it('un código incorrecto muestra qué pasó y no entra (demo: 111111)', async () => {
    const app = await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('111111');
    await press('button', 'Entrar');
    const wrongCode = 'Ese código no es correcto. Revísalo e inténtalo otra vez.';
    expect(await screen.findByText(wrongCode)).toBeOnTheScreen();
    // Es del código: va en las casillas, no sobre «Entrar».
    expect(screen.getByLabelText('Código que te llegó por mensaje')).toHaveProp(
      'accessibilityHint',
      wrongCode,
    );
    expect(app.getPathname()).toBe('/entrar');
    expect(useSession.getState().status).toBe('signedOut');
  });

  it('un error que no es del código (sin conexión) se dice sobre «Entrar»', async () => {
    const verify = jest
      .spyOn(authApi, 'verifyOtp')
      .mockRejectedValueOnce(new ApiError('OFFLINE', 0));
    const app = await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('123456');
    await press('button', 'Entrar');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No hay conexión. Revisa tu señal o tu Wi-Fi.',
    );
    expect(screen.getByLabelText('Código que te llegó por mensaje')).not.toHaveProp(
      'accessibilityHint',
      'No hay conexión. Revisa tu señal o tu Wi-Fi.',
    );
    expect(app.getPathname()).toBe('/entrar');
    verify.mockRestore();
  });

  it('al entrar guarda la sesión', async () => {
    await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('123456');
    await press('button', 'Entrar');
    await waitFor(() => expect(useSession.getState().status).toBe('signedIn'));
  });
});

describe('¿Cambiaste de número? (R2d y R2e)', () => {
  const continueButton = () => screen.getByRole('button', { name: 'Continuar' });

  it('«Continuar» pide un número válido y una forma de confirmar que eres tú', async () => {
    await renderApp('/recuperar');
    expect(screen.getByText('¿Cómo confirmamos que eres tú?')).toBeOnTheScreen();
    expect(continueButton()).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Tu número nuevo'), '414 555 0134');
    expect(continueButton()).toBeDisabled();

    await press('radio', /Con mi cédula/);
    expect(screen.getByRole('radio', { name: /Con mi cédula/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Con mi TikTok/ })).not.toBeChecked();
    expect(continueButton()).toBeEnabled();
  });

  it('lleva a R2e con el número nuevo, pide el código y entra', async () => {
    const app = await renderApp('/recuperar');
    await fireEvent.changeText(screen.getByLabelText('Tu número nuevo'), '414 555 0134');
    await press('radio', /Con mi TikTok/);
    await fireEvent.press(continueButton());

    await waitFor(() => expect(app.getPathname()).toBe('/recuperar/confirmar'));
    expect(screen.getByRole('header', { name: 'Confirma tu número nuevo' })).toBeOnTheScreen();
    expect(screen.getByText('+58 414 5550134')).toBeOnTheScreen();
    expect(screen.getByText('Confirmaremos que eres tú con tu TikTok.')).toBeOnTheScreen();
    const confirm = () => screen.getByRole('button', { name: 'Confirmar y entrar' });
    expect(confirm()).toBeDisabled();

    await press('radio', 'SMS');
    await press('button', 'Mandarme el código');
    await screen.findByLabelText('Código que te llegó por mensaje');
    await typeCode('123456');
    expect(confirm()).toBeEnabled();
    await fireEvent.press(confirm());
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });

  it('el prefijo abre la hoja de país con el título de recuperar', async () => {
    const app = await renderApp('/recuperar');
    await press('button', 'Prefijo +58, Venezuela. Cambiar país');
    await waitFor(() => expect(app.getPathname()).toBe('/pais'));
    expect(screen.getByText('Recuperar cuenta')).toBeOnTheScreen();
  });

  it('«No tengo ninguno de los dos» lleva a Escríbenos', async () => {
    const app = await renderApp('/recuperar');
    await press('link', /No tengo ninguno de los dos/);
    await waitFor(() => expect(app.getPathname()).toBe('/ayuda/escribenos'));
  });

  it('R2e sin número válido vuelve a R2d', async () => {
    const app = await renderApp('/recuperar/confirmar?phone=hola&method=tiktok');
    await waitFor(() => expect(app.getPathname()).toBe('/recuperar'));
  });
});

describe('Así funciona (R3)', () => {
  it('muestra los tres pasos con el mínimo de retiro y «Empezar» lleva a Inicio', async () => {
    // Viene de Crear cuenta con Venezuela confirmada.
    useCountryChoice.getState().confirm('VE');
    const app = await renderApp('/asi-funciona');
    expect(screen.getByText('Elige un trabajo')).toBeOnTheScreen();
    expect(screen.getByText('Publica tu video')).toBeOnTheScreen();
    // El mínimo es el del país, según la API (`GET /v1/countries`).
    expect(await screen.findByText(/Lo retiras desde \$10/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Atrás' })).toBeNull();

    await press('button', 'Empezar');
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
  });

  it('desde Ayuda usa el país de la cuenta', async () => {
    await renderApp('/asi-funciona?from=help&country=US');
    expect(await screen.findByText(/Lo retiras desde \$10/)).toBeOnTheScreen();
  });

  it('si no sabe el país, no inventa el mínimo', async () => {
    await renderApp('/asi-funciona?from=help');
    expect(await screen.findByText('Te pagamos por las vistas.')).toBeOnTheScreen();
    expect(screen.queryByText(/Lo retiras desde/)).toBeNull();
  });

  it('desde Ayuda lleva «Atrás»', async () => {
    await renderApp('/asi-funciona?from=help');
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeOnTheScreen();
  });
});
