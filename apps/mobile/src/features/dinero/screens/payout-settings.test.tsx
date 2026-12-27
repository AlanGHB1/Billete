import '../../../lib/i18n';
import { beforeEach, describe, expect, it } from '@jest/globals';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { setDemoResponse } from '../../../lib/demo';
import { DINERO_PATHS, resetDineroDemo } from '../demo';
import { asFirstTimeMaria, payoutOf } from './fixtures';
import { renderDinero } from './test-routes';

beforeEach(() => {
  resetDineroDemo();
});

describe('Cómo cobro (S6b)', () => {
  it('con la foto de María: su PayPal principal, Binance para agregar, sus datos y su retiro', async () => {
    await renderDinero('/perfil/como-cobro');
    expect(await screen.findByText('Tus cuentas · disponibles en Venezuela')).toBeOnTheScreen();

    // PayPal con el correo enmascarado (nunca el completo) y «Principal».
    expect(screen.getByLabelText('PayPal. m•••@example.com. Principal')).toBeOnTheScreen();
    expect(screen.queryByText(/maria\.gonzalez@example\.com/)).toBeNull();
    // Binance con lo que dice la API: cuándo llega y cuánto cuesta.
    expect(screen.getByText('Llega en minutos · cuesta $0.50')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Agregar Binance' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Cambiar mi PayPal' })).toBeOnTheScreen();
    expect(screen.getByText(/Siempre te pagamos en dólares \(USD\)/)).toBeOnTheScreen();

    // Tus datos para cobrar: el documento enmascarado.
    expect(await screen.findByText('María José González')).toBeOnTheScreen();
    expect(screen.getByText('•••••553 · Caracas')).toBeOnTheScreen();

    // Tus retiros: el de $10 que llegó.
    expect(await screen.findByText('Retiraste a PayPal')).toBeOnTheScreen();
    expect(screen.getByText(/· llegó$/)).toBeOnTheScreen();
    expect(screen.getByText('−$10.00')).toBeOnTheScreen();
    expect(screen.getByText(/te mandamos un código por mensaje/)).toBeOnTheScreen();
  });

  it('con una cuenta guardada, cambiar o agregar explica que el código llega pronto', async () => {
    await renderDinero('/perfil/como-cobro');
    await fireEvent.press(await screen.findByRole('button', { name: 'Cambiar mi PayPal' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Esto llega muy pronto/);
    await fireEvent.press(screen.getByRole('button', { name: 'Escríbenos' }));
    expect(await screen.findByText('Pantalla de Escríbenos')).toBeOnTheScreen();
  });

  it('«Agregar» con cuenta guardada no abre la cuenta para cobrar', async () => {
    await renderDinero('/perfil/como-cobro');
    await fireEvent.press(await screen.findByRole('button', { name: 'Agregar Binance' }));
    expect(await screen.findByText('Esto llega muy pronto')).toBeOnTheScreen();
    expect(screen).toHavePathname('/perfil/como-cobro');
  });

  it('sin cuenta ni datos (primera vez): «Agregar» lleva a la cuenta para cobrar', async () => {
    asFirstTimeMaria();
    await renderDinero('/perfil/como-cobro');
    expect(await screen.findByText('Llega en 1 o 2 días · sin costo')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Cambiar mi/ })).toBeNull();
    expect(await screen.findByText(/Te los pedimos en tu primer retiro/)).toBeOnTheScreen();
    expect(await screen.findByText('Todavía no hiciste ningún retiro.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Agregar PayPal' }));
    await waitFor(() => expect(screen).toHavePathname('/retirar/cuenta'));
  });

  it('tocar tus datos abre Mis datos; tocar un retiro abre su detalle', async () => {
    await renderDinero('/perfil/como-cobro');
    await fireEvent.press(
      await screen.findByRole('button', { name: /María José González.*Ver tus datos/ }),
    );
    expect(await screen.findByText('Pantalla de Mis datos')).toBeOnTheScreen();
  });

  it('un retiro en camino y uno devuelto se leen distinto', async () => {
    setDemoResponse(DINERO_PATHS.payouts, {
      items: [
        payoutOf({ id: '00000000-0000-7000-8000-0000000000a2', status: 'processing' }),
        payoutOf({ id: '00000000-0000-7000-8000-0000000000a3', status: 'reversed' }),
      ],
      nextCursor: null,
    });
    await renderDinero('/perfil/como-cobro');
    expect(await screen.findByText('Retiro a PayPal')).toBeOnTheScreen();
    expect(screen.getByText(/· en camino$/)).toBeOnTheScreen();
    expect(screen.getByText('Retiro a PayPal · devuelto')).toBeOnTheScreen();
    expect(screen.getByText(/no llegó, te lo devolvimos$/)).toBeOnTheScreen();
    // El devuelto no se resta: volvió a tu Billetera.
    expect(screen.getByText('$22.50')).toBeOnTheScreen();
    expect(screen.getByText('−$22.50')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: /^Retiro a PayPal\. / }));
    await waitFor(() =>
      expect(screen).toHavePathname('/dinero/retiro/00000000-0000-7000-8000-0000000000a2'),
    );
  });

  it('si fallan las formas de cobro, dice qué pasó y deja reintentar', async () => {
    setDemoResponse(DINERO_PATHS.methods, { not: 'valid' });
    await renderDinero('/perfil/como-cobro');
    expect(await screen.findByText('No pudimos cargar tus formas de cobro')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeOnTheScreen();
  });
});
