import '../lib/i18n';
import { describe, expect, it, jest } from '@jest/globals';
import NetInfo from '@react-native-community/netinfo';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { ApiError } from '../lib/api';
import { RootErrorBoundary } from '../lib/RootErrorBoundary';
import { renderWithTheme, TestProviders } from '../test-utils';
import { ErrorScreen, OfflineScreen } from './FullScreenState';
import { LoadFailureScreen } from './LoadFailureScreen';

const mockedUseNetInfo = NetInfo.useNetInfo as unknown as jest.Mock;

describe('X1 · No hay conexión', () => {
  it('dice qué pasa, que no se pierde nada y deja reintentar', async () => {
    const onRetry = jest.fn();
    await renderWithTheme(<OfflineScreen onRetry={onRetry} />);
    expect(screen.getByRole('header', { name: 'No hay conexión' })).toBeOnTheScreen();
    expect(screen.getByText('Revisa tu señal o tu Wi-Fi e inténtalo otra vez.')).toBeOnTheScreen();
    expect(
      screen.getByText('Tu dinero y tus videos están a salvo. No se pierde nada.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('no repite la franja «Sin conexión»: la pantalla ya es el aviso', async () => {
    mockedUseNetInfo.mockReturnValue({ isConnected: false, isInternetReachable: false });
    try {
      await renderWithTheme(<OfflineScreen onRetry={() => undefined} />);
      expect(screen.queryByText('Sin conexión · ves lo último que cargamos')).toBeNull();
    } finally {
      mockedUseNetInfo.mockReturnValue({ isConnected: true, isInternetReachable: true });
    }
  });
});

describe('X2 · Algo salió mal', () => {
  it('«No es tu culpa», reintentar y escríbenos', async () => {
    const onRetry = jest.fn();
    const onWriteUs = jest.fn();
    await renderWithTheme(<ErrorScreen onRetry={onRetry} onWriteUs={onWriteUs} />, 'dark');
    expect(screen.getByRole('header', { name: 'Algo salió mal' })).toBeOnTheScreen();
    expect(screen.getByText('Tu dinero y tus videos están a salvo.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Si sigue pasando, escríbenos' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onWriteUs).toHaveBeenCalledTimes(1);
  });

  it('sin `onWriteUs`, no ofrece escribir', async () => {
    await renderWithTheme(<ErrorScreen onRetry={() => undefined} />);
    expect(screen.queryByRole('button', { name: 'Si sigue pasando, escríbenos' })).toBeNull();
  });
});

describe('LoadFailureScreen elige', () => {
  it('sin conexión (error OFFLINE): X1', async () => {
    await renderWithTheme(
      <LoadFailureScreen error={new ApiError('OFFLINE', 0)} onRetry={() => undefined} />,
    );
    expect(screen.getByText('No hay conexión')).toBeOnTheScreen();
  });

  it('el teléfono dice que no hay red, aunque el error sea otro: X1', async () => {
    mockedUseNetInfo.mockReturnValue({ isConnected: false, isInternetReachable: false });
    try {
      await renderWithTheme(
        <LoadFailureScreen error={new ApiError('INTERNAL_ERROR', 500)} onRetry={() => undefined} />,
      );
      expect(screen.getByText('No hay conexión')).toBeOnTheScreen();
    } finally {
      mockedUseNetInfo.mockReturnValue({ isConnected: true, isInternetReachable: true });
    }
  });

  it('error del servidor con conexión: X2', async () => {
    await renderWithTheme(
      <LoadFailureScreen error={new ApiError('INTERNAL_ERROR', 500)} onRetry={() => undefined} />,
    );
    expect(screen.getByText('Algo salió mal')).toBeOnTheScreen();
  });
});

describe('Si una pantalla se rompe', () => {
  it('sale X2 en vez de una pantalla en blanco, y «Reintentar» la vuelve a dibujar', async () => {
    let broken = true;
    function Fragile() {
      if (broken) throw new Error('se rompió al dibujar');
      return <Text>Pantalla sana</Text>;
    }
    const silence = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await renderRouter(
        { _layout: { default: () => <Slot />, ErrorBoundary: RootErrorBoundary }, index: Fragile },
        {
          initialUrl: '/',
          wrapper: ({ children }: { children: ReactNode }) => (
            <TestProviders>{children}</TestProviders>
          ),
        },
      );
      expect(await screen.findByText('Algo salió mal')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Si sigue pasando, escríbenos' })).toBeNull();

      broken = false;
      await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
      expect(await screen.findByText('Pantalla sana')).toBeOnTheScreen();
    } finally {
      silence.mockRestore();
    }
  });
});
