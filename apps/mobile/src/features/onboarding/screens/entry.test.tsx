import '../../../lib/i18n';
import { CURRENT_TERMS_VERSION } from '@billete/shared';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { readSessionToken } from '../../../lib/secureStorage';
import {
  API_COUNTRIES,
  TEST_SESSION_TOKEN,
  apiError,
  goOffline,
  json,
  mockApi,
  mockAuthApi,
  requestsTo,
} from '../../../test-api';
import { createAppWrapper } from '../../../test-utils';
import { ProvisionalHomeScreen, useSessionStore } from '../../auth';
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
  inicio: ProvisionalHomeScreen,
};

function renderApp(initialUrl: string) {
  return renderRouter(ROUTES, {
    initialUrl,
    wrapper: createAppWrapper(),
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

const SEND_OTP = 'POST /api/auth/phone-number/send-otp';
const VERIFY = 'POST /api/auth/phone-number/verify';

beforeEach(() => {
  useCountryChoice.getState().reset();
  mockAuthApi();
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

    // El código salió por el canal elegido y la cuenta se creó con lo de la pantalla.
    const [send] = requestsTo(SEND_OTP);
    expect(send?.headers.get('x-otp-channel')).toBe('sms');
    expect(send?.body).toEqual({ phoneNumber: '+584125550134' });
    const [verify] = requestsTo(VERIFY);
    expect(verify?.headers.get('x-auth-intent')).toBeNull();
    expect(verify?.body).toEqual({
      phoneNumber: '+584125550134',
      code: '123456',
      firstName: 'María',
      lastName: 'Pérez',
      countryCode: 'VE',
      isAdultConfirmed: true,
      termsVersionAccepted: CURRENT_TERMS_VERSION,
    });
    expect(readSessionToken()).toBe(TEST_SESSION_TOKEN);
    // «Así funciona» ya sabe el mínimo de retiro del país de la cuenta.
    expect(await screen.findByText(/Lo retiras desde \$10/)).toBeOnTheScreen();
  });

  it('si el código no sale, dice por qué y deja pedirlo otra vez', async () => {
    mockApi({ [SEND_OTP]: () => apiError('RATE_LIMITED', 429) });
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    expect(
      await screen.findByText('Hiciste muchos intentos. Espera un rato y vuelve a probar.'),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('Código que te llegó por mensaje')).toBeNull();

    mockApi({ [SEND_OTP]: () => json({ message: 'code sent' }) });
    await press('button', 'Mandarme el código');
    expect(await screen.findByLabelText('Código que te llegó por mensaje')).toBeOnTheScreen();
    expect(screen.queryByText(/Hiciste muchos intentos/)).toBeNull();
  });

  it('sin la lista de países de la API, la tarjeta no dice que no estamos y deja reintentar', async () => {
    mockApi({ 'GET /v1/countries': () => apiError('INTERNAL_ERROR', 500) });
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    expect(
      await screen.findByText('No pudimos comprobar tu país. Revisa tu conexión.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Todavía no estamos en tu país/)).toBeNull();

    mockApi({ 'GET /v1/countries': () => json({ items: API_COUNTRIES }) });
    await press('button', 'Reintentar');
    expect(await screen.findByText('¿Vives en Venezuela?')).toBeOnTheScreen();
  });

  it('cambiar el número después de pedir el código obliga a pedirlo otra vez', async () => {
    await renderApp('/crear-cuenta');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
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
    expect(app.getPathname()).toBe('/pais');
    expect(screen.getByRole('header', { name: '¿En qué país vives?' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Venezuela, prefijo +58' })).toBeChecked();
    // Las formas de cobro de cada país las da la API.
    expect(screen.getByText('Binance')).toBeOnTheScreen();

    await press('radio', 'Estados Unidos, prefijo +1');
    expect(screen.getByText('Cómo cobras en Estados Unidos')).toBeOnTheScreen();
    expect(screen.queryByText('Binance')).toBeNull();
    await press('button', 'Listo');

    expect(app.getPathname()).toBe('/crear-cuenta');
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

    expect(app.getPathname()).toBe('/crear-cuenta');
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
    expect(app.getPathname()).toBe('/terminos');
    expect(screen.getByText('Tienes 18 años o más')).toBeOnTheScreen();
    expect(screen.getByText('No vendemos tus datos')).toBeOnTheScreen();
    await press('button', 'Entendido');
    expect(app.getPathname()).toBe('/crear-cuenta');
  });

  it('llega con el número ya escrito si viene de Entrar', async () => {
    await renderApp('/crear-cuenta?phone=4125550134');
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('4125550134');
    expect(screen.queryByText(/No hay cuenta con este número/)).toBeNull();
  });
});

describe('Entrar (R2b)', () => {
  it('«Entrar» se enciende con número válido y los 6 dígitos, y lleva a Inicio', async () => {
    const app = await renderApp('/entrar');
    const enter = () => screen.getByRole('button', { name: 'Entrar' });
    expect(enter()).toBeDisabled();

    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await typeCode('12345');
    expect(enter()).toBeDisabled();
    await typeCode('123456');
    expect(enter()).toBeEnabled();

    await fireEvent.press(enter());
    await waitFor(() => expect(app.getPathname()).toBe('/inicio'));
    const [verify] = requestsTo(VERIFY);
    expect(verify?.headers.get('x-auth-intent')).toBe('login');
    expect(verify?.body).toEqual({ phoneNumber: '+584125550134', code: '123456' });
    expect(readSessionToken()).toBe(TEST_SESSION_TOKEN);
    expect(await screen.findByText('Entraste como María.')).toBeOnTheScreen();
  });

  async function phoneAndCode() {
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await typeCode('123456');
  }

  it('un código equivocado se dice debajo de las casillas y no entra', async () => {
    mockApi({ [VERIFY]: () => apiError('OTP_INVALID', 400) });
    const app = await renderApp('/entrar');
    await phoneAndCode();
    await press('button', 'Entrar');
    const wrongCode = 'Ese código no es correcto. Revísalo e inténtalo otra vez.';
    expect(await screen.findByText(wrongCode)).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/entrar');
    expect(readSessionToken()).toBeNull();

    // Al corregir el código, el aviso se va.
    await typeCode('654321');
    expect(screen.queryByText(wrongCode)).toBeNull();
  });

  it('si el número no tiene cuenta, pasa a Crear cuenta con el número y un aviso', async () => {
    mockApi({ [VERIFY]: () => apiError('NEEDS_SIGN_UP', 404) });
    const app = await renderApp('/entrar');
    await phoneAndCode();
    await press('button', 'Entrar');
    await waitFor(() => expect(app.getPathname()).toBe('/crear-cuenta'));
    expect(screen.getByText('No hay cuenta con este número. Vamos a crearla.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('412 555 0134');
    expect(readSessionToken()).toBeNull();
  });

  it('sin conexión lo dice sobre «Entrar» y no cierra la pantalla', async () => {
    const app = await renderApp('/entrar');
    await phoneAndCode();
    goOffline();
    await press('button', 'Entrar');
    expect(
      await screen.findByText('No hay conexión. Revisa tu señal o tu Wi-Fi.'),
    ).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/entrar');
  });

  it('el código vale solo para el número al que se mandó, también si cambia el país', async () => {
    await renderApp('/entrar');
    await typePhone('212 555 0134');
    await press('button', 'Mandarme el código');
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
    expect(app.getPathname()).toBe('/crear-cuenta');
    expect(screen.getByLabelText('Tu teléfono')).toHaveDisplayValue('412 555 0134');
  });

  it('«¿Cambiaste de número?» aparece con el código y lleva a recuperar la cuenta', async () => {
    const app = await renderApp('/entrar');
    await typePhone('412 555 0134');
    await press('button', 'Mandarme el código');
    await press('link', /Cambiaste de número/);
    expect(app.getPathname()).toBe('/recuperar');
    expect(screen.getByRole('header', { name: '¿Cambiaste de número?' })).toBeOnTheScreen();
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

    expect(app.getPathname()).toBe('/recuperar/confirmar');
    expect(screen.getByRole('header', { name: 'Confirma tu número nuevo' })).toBeOnTheScreen();
    expect(screen.getByText('+58 414 5550134')).toBeOnTheScreen();
    expect(screen.getByText('Confirmaremos que eres tú con tu TikTok.')).toBeOnTheScreen();
    const confirm = () => screen.getByRole('button', { name: 'Confirmar y entrar' });
    expect(confirm()).toBeDisabled();

    await press('radio', 'SMS');
    await press('button', 'Mandarme el código');
    await typeCode('123456');
    expect(confirm()).toBeEnabled();
    await fireEvent.press(confirm());
    // Recuperar aún no abre sesión (llega con la conexión con TikTok): Inicio, sin sesión,
    // vuelve a la Bienvenida.
    await waitFor(() => expect(app.getPathname()).toBe('/'));
  });

  it('el prefijo abre la hoja de país con el título de recuperar', async () => {
    const app = await renderApp('/recuperar');
    await press('button', 'Prefijo +58, Venezuela. Cambiar país');
    expect(app.getPathname()).toBe('/pais');
    expect(screen.getByText('Recuperar cuenta')).toBeOnTheScreen();
  });

  it('«No tengo ninguno de los dos» lleva a Escríbenos', async () => {
    const app = await renderApp('/recuperar');
    await press('link', /No tengo ninguno de los dos/);
    expect(app.getPathname()).toBe('/ayuda/escribenos');
  });

  it('R2e sin número válido vuelve a R2d', async () => {
    const app = await renderApp('/recuperar/confirmar?phone=hola&method=tiktok');
    expect(app.getPathname()).toBe('/recuperar');
  });
});

describe('Así funciona (R3)', () => {
  it('muestra los tres pasos con el mínimo de retiro y «Empezar» lleva a Inicio', async () => {
    await act(() => useSessionStore.getState().signIn(TEST_SESSION_TOKEN));
    const app = await renderApp('/asi-funciona');
    expect(screen.getByText('Elige un trabajo')).toBeOnTheScreen();
    expect(screen.getByText('Publica tu video')).toBeOnTheScreen();
    // El mínimo es el del país de la cuenta, según la API.
    expect(await screen.findByText(/Lo retiras desde \$10/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Atrás' })).toBeNull();

    await press('button', 'Empezar');
    expect(app.getPathname()).toBe('/inicio');
  });

  it('si no sabe el país, no inventa el mínimo', async () => {
    await renderApp('/asi-funciona?from=help');
    expect(screen.getByText('Te pagamos por las vistas.')).toBeOnTheScreen();
    expect(screen.queryByText(/Lo retiras desde/)).toBeNull();
  });

  it('desde Ayuda lleva «Atrás»', async () => {
    await renderApp('/asi-funciona?from=help');
    expect(screen.getByRole('button', { name: 'Atrás' })).toBeOnTheScreen();
  });
});

describe('Inicio provisional y sesión', () => {
  it('«Cerrar sesión» la anula en la API, borra el token y vuelve a la Bienvenida', async () => {
    await act(() => useSessionStore.getState().signIn(TEST_SESSION_TOKEN));
    const app = await renderApp('/inicio');
    expect(await screen.findByText('Entraste como María.')).toBeOnTheScreen();

    await press('button', 'Cerrar sesión');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
    const [signOut] = requestsTo('POST /api/auth/sign-out');
    expect(signOut?.headers.get('authorization')).toBe(`Bearer ${TEST_SESSION_TOKEN}`);
    expect(readSessionToken()).toBeNull();
  });

  it('sin conexión, «Cerrar sesión» igual la cierra en el teléfono', async () => {
    await act(() => useSessionStore.getState().signIn(TEST_SESSION_TOKEN));
    const app = await renderApp('/inicio');
    await screen.findByText('Entraste como María.');
    goOffline();
    await press('button', 'Cerrar sesión');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
    expect(readSessionToken()).toBeNull();
  });

  it('si la API ya no reconoce la sesión, se cierra en el teléfono', async () => {
    mockApi({ 'GET /api/auth/get-session': () => json(null) });
    await act(() => useSessionStore.getState().signIn(TEST_SESSION_TOKEN));
    const app = await renderApp('/inicio');
    await waitFor(() => expect(app.getPathname()).toBe('/'));
    expect(readSessionToken()).toBeNull();
  });
});
