import '../../../lib/i18n';
import {
  balanceSchema,
  movementsPageSchema,
  payoutMethodListSchema,
  payoutsPageSchema,
} from '@billete/shared';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { readDemo, setDemoResponse } from '../../../lib/demo';
import { DINERO_PATHS, demoRequestPayout, resetDineroDemo } from '../demo';
import { ACCOUNT_ID, asFirstTimeMaria, balanceOf, paypalAccounts, verifiedKyc } from './fixtures';
import { renderDinero } from './test-routes';

const demo = (path: string) => readDemo(path, { guest: false });

beforeEach(() => {
  resetDineroDemo();
  // Estos tests recorren el flujo desde la primera vez.
  asFirstTimeMaria();
});

async function fillKyc() {
  await fireEvent.changeText(
    screen.getByLabelText('Nombre completo (como en tu cédula)'),
    'María José González',
  );
  await fireEvent.changeText(screen.getByLabelText('Número de cédula'), 'V-27.418.553');
  await fireEvent.changeText(screen.getByLabelText('Ciudad'), 'Caracas');
  await fireEvent.changeText(
    screen.getByLabelText('Dirección'),
    'Av. Francisco de Miranda, Edif. Sol',
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));
}

describe('Retirar en modo demo (S5a → S5a2 → S5b → S5c)', () => {
  it('María hace su primer retiro a PayPal y todo queda coherente', async () => {
    const app = await renderDinero('/mi-dinero');
    await fireEvent.press(await screen.findByRole('button', { name: 'Retirar mi dinero' }));

    // S5a: sin «Tus datos» empieza aquí, paso 1 de 3.
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/datos'));
    expect(await screen.findByText('Retirar mi dinero · 1 de 3')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));
    expect(
      await screen.findByText('Escribe tu nombre completo, como en tu documento.'),
    ).toBeOnTheScreen();
    await fillKyc();

    // S5a2: cuenta para cobrar, paso 2 de 3, con los métodos del país.
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/cuenta'));
    expect(await screen.findByText('Retirar mi dinero · 2 de 3')).toBeOnTheScreen();
    expect(
      await screen.findByRole('radio', { name: /PayPal\. Llega en 1 o 2 días · sin costo/ }),
    ).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /Binance\. Llega en minutos · cuesta \$0\.50/ }),
    ).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('El correo de tu PayPal'), 'no-es-correo');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));
    expect(
      await screen.findByText('Revisa el correo: debe ser como nombre@gmail.com.'),
    ).toBeOnTheScreen();
    await fireEvent.changeText(
      screen.getByLabelText('El correo de tu PayPal'),
      'Maria.Gonzalez@gmail.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));

    // S5b: mínimo y «Todo» salen de la API; «Todo» va elegido.
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/monto'));
    expect(await screen.findByText('Retirar mi dinero · 3 de 3')).toBeOnTheScreen();
    expect(await screen.findByRole('radio', { name: '$10.00 (mínimo)' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Todo, $22.50' })).toBeChecked();
    expect(screen.getByText('m•••@gmail.com · llega en 1 o 2 días')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Retirar $22.50' }));

    // S5c: lo que llega y cuándo, de la respuesta de la API.
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/listo'));
    expect(
      await screen.findByText('Te mandamos $22.50 a tu PayPal. Llega en 1 o 2 días.'),
    ).toBeOnTheScreen();

    // La demo imita la API: saldo, aviso, movimientos y retiros cambian juntos.
    const balance = balanceSchema.parse(demo(DINERO_PATHS.balance));
    expect(balance).toMatchObject({
      availableCents: 0,
      missingCents: 1000,
      canWithdraw: false,
      notice: 'payout_in_flight',
    });
    const movements = movementsPageSchema.parse(demo(DINERO_PATHS.movements));
    expect(movements.items[0]).toMatchObject({ kind: 'payout', amountCents: -2250 });
    const payouts = payoutsPageSchema.parse(demo(DINERO_PATHS.payouts));
    expect(payouts.items).toHaveLength(1);
    expect(payouts.items[0]).toMatchObject({ status: 'processing', id: balance.latestPayoutId });
    expect(demo(DINERO_PATHS.kyc)).toMatchObject({
      status: 'verified',
      kyc: { documentType: 'cedula', documentNumberMasked: '•••••553' },
    });

    // S5·→ desde «Ver cómo va mi retiro».
    await fireEvent.press(screen.getByRole('button', { name: 'Ver cómo va mi retiro' }));
    expect(await screen.findByText('Tu retiro va en camino')).toBeOnTheScreen();
    expect(screen.getByText('PayPal lo está procesando')).toBeOnTheScreen();
  });

  it('a Binance la comisión la descuenta la API: llega el neto', async () => {
    setDemoResponse(DINERO_PATHS.kyc, verifiedKyc);
    const app = await renderDinero('/retirar');
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/cuenta'));
    expect(await screen.findByText('Retirar mi dinero · 1 de 2')).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole('radio', { name: /^Binance/ }));
    await fireEvent.changeText(screen.getByLabelText('Tu Pay ID de Binance'), '382 914 557');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));

    await waitFor(() => expect(app.getPathname()).toBe('/retirar/monto'));
    expect(await screen.findByText('•••••4557 · llega en minutos · $0.50')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Retirar $22.50' }));
    expect(
      await screen.findByText('Te mandamos $22.00 a tu Binance. Llega en minutos.'),
    ).toBeOnTheScreen();
    const movements = movementsPageSchema.parse(demo(DINERO_PATHS.movements));
    expect(movements.items.slice(0, 2).map((item) => [item.kind, item.amountCents])).toEqual([
      ['payout_fee', -50],
      ['payout', -2200],
    ]);
  });

  it('con datos y cuenta, «Retirar» va directo a S5b, sin número de paso', async () => {
    setDemoResponse(DINERO_PATHS.kyc, verifiedKyc);
    setDemoResponse(DINERO_PATHS.accounts, paypalAccounts);
    const app = await renderDinero('/retirar');
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/monto'));
    expect(await screen.findByRole('button', { name: 'Retirar $22.50' })).toBeOnTheScreen();
    expect(screen.getByText('Retirar mi dinero')).toBeOnTheScreen();
  });

  it('la misma Idempotency-Key no mueve el dinero dos veces', () => {
    setDemoResponse(DINERO_PATHS.kyc, verifiedKyc);
    setDemoResponse(DINERO_PATHS.accounts, paypalAccounts);
    const input = { payoutAccountId: ACCOUNT_ID, amountCents: 1000 };
    const first = demoRequestPayout(input, 'clave-de-prueba-1');
    const again = demoRequestPayout(input, 'clave-de-prueba-1');
    expect(again).toEqual(first);
    expect(balanceSchema.parse(demo(DINERO_PATHS.balance)).availableCents).toBe(1250);
  });
});

describe('Errores de S5b', () => {
  async function openAmount() {
    setDemoResponse(DINERO_PATHS.kyc, verifiedKyc);
    setDemoResponse(DINERO_PATHS.accounts, paypalAccounts);
    const app = await renderDinero('/retirar/monto');
    expect(await screen.findByRole('button', { name: 'Retirar $22.50' })).toBeOnTheScreen();
    return app;
  }

  it('INSUFFICIENT_FUNDS: lo dice y vuelve a pedir el saldo', async () => {
    await openAmount();
    // El saldo cambió mientras miraba la pantalla.
    setDemoResponse(DINERO_PATHS.balance, balanceOf({ availableCents: 1500 }));
    await fireEvent.press(screen.getByRole('button', { name: 'Retirar $22.50' }));
    expect(
      await screen.findByText('No tienes tanto dinero disponible. Elige un monto menor.'),
    ).toBeOnTheScreen();
    expect(await screen.findByRole('button', { name: 'Retirar $15.00' })).toBeOnTheScreen();
  });

  it('PAYOUT_BELOW_MINIMUM: lo dice y vuelve a pedir el mínimo', async () => {
    await openAmount();
    const methods = payoutMethodListSchema.parse(demo(DINERO_PATHS.methods));
    setDemoResponse(DINERO_PATHS.methods, {
      ...methods,
      items: methods.items.map((item) => ({ ...item, minPayoutCents: 3000 })),
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Retirar $22.50' }));
    expect(
      await screen.findByText('Ese monto es menor que el mínimo para retirar.'),
    ).toBeOnTheScreen();
  });

  it('KYC_REQUIRED: lo dice y lleva a completar los datos', async () => {
    const app = await openAmount();
    setDemoResponse(DINERO_PATHS.kyc, { status: 'missing', kyc: null });
    await fireEvent.press(screen.getByRole('button', { name: 'Retirar $22.50' }));
    expect(
      await screen.findByText('Antes de tu primer retiro, completa tus datos.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar mis datos' }));
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/datos'));
  });
});
