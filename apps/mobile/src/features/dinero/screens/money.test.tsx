import '../../../lib/i18n';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { ApiError } from '../../../lib/api';
import { setDemoResponse } from '../../../lib/demo';
import * as dineroApi from '../api';
import { DINERO_PATHS, resetDineroDemo } from '../demo';
import { balanceOf, emptyPage, paypalAccounts, PAYOUT_ID, payoutOf } from './fixtures';
import { renderDinero } from './test-routes';

beforeEach(() => {
  resetDineroDemo();
});

describe('Mi dinero (S5)', () => {
  it('con la foto de María: Billetera, retirar, en camino por video y movimientos', async () => {
    await renderDinero('/mi-dinero');
    // María ya retiró $10 de sus $22.50 (foto de demo): le quedan $12.50.
    expect(await screen.findByText('$12.50')).toBeOnTheScreen();
    expect(screen.getByText('+$18.60 esta semana')).toBeOnTheScreen();
    expect(screen.getByText('$10.20 en camino')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retirar mi dinero' })).toBeEnabled();
    expect(screen.getByText('Puedes retirar $12.50')).toBeOnTheScreen();

    // Lo que está en camino, por video y con la fecha en que termina de contar.
    expect(await screen.findByText('Clip de hoy')).toBeOnTheScreen();
    expect(screen.getByText('$6.80')).toBeOnTheScreen();
    expect(screen.getAllByText(/Cuenta vistas hasta el/)).toHaveLength(2);

    // Movimientos con el monto con signo de la API.
    expect(await screen.findByText('+$12.40')).toBeOnTheScreen();
    expect(screen.getAllByText('Ganaste')).toHaveLength(3);
    expect(screen.getByText('Retiraste a PayPal')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ver más movimientos' })).toBeNull();
  });

  it('S5·0 primera vez en $0: «Retirar» apagado, cómo llega el dinero y sin movimientos', async () => {
    setDemoResponse(
      DINERO_PATHS.balance,
      balanceOf({
        availableCents: 0,
        pendingCents: 0,
        thisWeekCents: 0,
        missingCents: 1000,
        canWithdraw: false,
      }),
    );
    setDemoResponse(DINERO_PATHS.movements, emptyPage);
    setDemoResponse(DINERO_PATHS.pendingEarnings, { items: [], totalCents: 0 });
    await renderDinero('/mi-dinero');

    expect(await screen.findByText('$0.00')).toBeOnTheScreen();
    expect(screen.getByText('Tu primer dinero llega con tu primer video')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retirar mi dinero' })).toBeDisabled();
    expect(screen.getByText('Podrás retirar cuando tengas $10.00 o más')).toBeOnTheScreen();
    expect(screen.getByText('Así llega tu dinero')).toBeOnTheScreen();
    expect(await screen.findByText('Aún no hay movimientos')).toBeOnTheScreen();
  });

  it('S5·<5 menos del mínimo: «Te faltan» y la barra con los números de la API', async () => {
    setDemoResponse(
      DINERO_PATHS.balance,
      balanceOf({
        availableCents: 870,
        pendingCents: 240,
        thisWeekCents: 120,
        missingCents: 130,
        pendingCoversMissing: true,
        canWithdraw: false,
      }),
    );
    const app = await renderDinero('/mi-dinero');

    expect(await screen.findByText('Te faltan $1.30 para retirar')).toBeOnTheScreen();
    expect(screen.getByRole('progressbar', { name: 'Llevas $8.70 de $10.00' })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Puedes retirar desde $10.00. Con los $2.40 que vienen en camino ya llegas.',
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retirar mi dinero' })).toBeDisabled();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Hacer otro video para llegar antes' }),
    );
    await waitFor(() => expect(app.getPathname()).toBe('/trabajos'));
  });

  it('S5·→ retiro en camino: pasos, plazo de la API y «Escríbenos»', async () => {
    setDemoResponse(
      DINERO_PATHS.balance,
      balanceOf({
        availableCents: 0,
        missingCents: 1000,
        canWithdraw: false,
        notice: 'payout_in_flight',
        latestPayoutId: PAYOUT_ID,
      }),
    );
    setDemoResponse(DINERO_PATHS.payout(PAYOUT_ID), payoutOf({}));
    const app = await renderDinero('/mi-dinero');

    expect(await screen.findByText('Tu retiro va en camino')).toBeOnTheScreen();
    expect(screen.getByText('A PayPal · m•••@gmail.com')).toBeOnTheScreen();
    expect(screen.getByText('PayPal lo está procesando')).toBeOnTheScreen();
    expect(screen.getByText('Puede tardar 1 o 2 días')).toBeOnTheScreen();
    expect(screen.getByText(/^A más tardar el /)).toBeOnTheScreen();
    // Con el aviso arriba no hay otro botón principal.
    expect(screen.queryByRole('button', { name: 'Retirar mi dinero' })).toBeNull();

    await fireEvent.press(screen.getByRole('link', { name: 'Escríbenos' }));
    await waitFor(() => expect(app.getPathname()).toBe('/ayuda/escribenos'));
  });

  it('S5·! retiro que falló: no perdió nada y «Corregir mi correo» muestra el aviso del código', async () => {
    setDemoResponse(
      DINERO_PATHS.balance,
      balanceOf({ notice: 'payout_failed', latestPayoutId: PAYOUT_ID }),
    );
    setDemoResponse(
      DINERO_PATHS.payout(PAYOUT_ID),
      payoutOf({
        status: 'reversed',
        failureCode: 'destination_not_found',
        failedAt: '2026-12-15T15:00:00.000Z',
        reversedAt: '2026-12-15T15:00:00.000Z',
      }),
    );
    setDemoResponse(DINERO_PATHS.accounts, paypalAccounts);
    const app = await renderDinero('/mi-dinero');

    expect(await screen.findByText('Tu retiro no llegó')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'PayPal no encontró la cuenta m•••@gmail.com. Puede que tenga una letra mal.',
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText('No perdiste nada: te devolvimos los $22.50 a tu Billetera.'),
    ).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Corregir mi correo' }));
    await waitFor(() => expect(app.getPathname()).toBe('/retirar/cuenta'));
    expect(await screen.findByText('Corrige tu cuenta para cobrar')).toBeOnTheScreen();
    await fireEvent.changeText(
      await screen.findByLabelText('El correo de tu PayPal'),
      'maria.gonzalez@gmail.com',
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar y seguir' }));
    expect(
      await screen.findByText(
        'Para cambiar tu cuenta para cobrar, primero confirmamos que eres tú con un código.',
      ),
    ).toBeOnTheScreen();
    expect(app.getPathname()).toBe('/retirar/cuenta');
  });

  it('si no carga el saldo y no hay nada guardado: X2 a pantalla completa y reintentar', async () => {
    setDemoResponse(DINERO_PATHS.balance, undefined);
    await renderDinero('/mi-dinero');
    expect(await screen.findByText('Algo salió mal')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Si sigue pasando, escríbenos' }));
    expect(await screen.findByText('Pantalla de Escríbenos')).toBeOnTheScreen();
  });

  it('X2: «Reintentar» vuelve a pedir el saldo', async () => {
    setDemoResponse(DINERO_PATHS.balance, undefined);
    await renderDinero('/mi-dinero');
    await screen.findByText('Algo salió mal');
    setDemoResponse(DINERO_PATHS.balance, balanceOf({}));
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('$22.50')).toBeOnTheScreen();
  });

  it('sin conexión y sin saldo guardado: X1 «No hay conexión»', async () => {
    const offline = jest
      .spyOn(dineroApi, 'fetchBalance')
      .mockRejectedValue(new ApiError('OFFLINE', 0));
    try {
      await renderDinero('/mi-dinero');
      expect(await screen.findByText('No hay conexión')).toBeOnTheScreen();
      expect(
        screen.getByText('Revisa tu señal o tu Wi-Fi e inténtalo otra vez.'),
      ).toBeOnTheScreen();
    } finally {
      offline.mockRestore();
    }
  });

  it('el retiro en su pantalla (S5c → «Ver cómo va mi retiro»)', async () => {
    setDemoResponse(
      DINERO_PATHS.payout(PAYOUT_ID),
      payoutOf({ status: 'completed', completedAt: '2026-12-16T10:00:00.000Z' }),
    );
    await renderDinero(`/dinero/retiro/${PAYOUT_ID}`);
    expect(await screen.findByText('Tu dinero llegó')).toBeOnTheScreen();
    expect(screen.getByText('Llegó a tu PayPal')).toBeOnTheScreen();
  });
});
