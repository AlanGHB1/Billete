import '../lib/i18n';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import NetInfo from '@react-native-community/netinfo';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import { useState } from 'react';
import { Dimensions, StyleSheet, Text as NativeText, type TextStyle } from 'react-native';
import { renderWithTheme } from '../test-utils';
import { fontScaleFactor, ThemeProvider, useTheme } from '../theme';
import { Avatar, initials } from './Avatar';
import { OfflineBanner } from './OfflineBanner';
import { Screen } from './Screen';
import { SwitchRow } from './SwitchRow';
import { Text } from './Text';

const mockedUseNetInfo = NetInfo.useNetInfo as unknown as jest.Mock;

describe('Avatar', () => {
  it('saca las iniciales de la primera y la última palabra', () => {
    expect(initials('María José González')).toBe('MG');
    expect(initials('  maría ')).toBe('M');
    expect(initials('')).toBe('');
  });

  it('muestra las iniciales y es decorativo', async () => {
    await renderWithTheme(<Avatar name="María González" />);
    expect(screen.getByText('MG', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('OfflineBanner (X3)', () => {
  it('dice que no hay conexión y «Reintentar» avisa', async () => {
    const onRetry = jest.fn();
    await renderWithTheme(<OfflineBanner onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Sin conexión · ves lo último que cargamos/,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('Screen la muestra sola cuando el teléfono pierde la conexión', async () => {
    mockedUseNetInfo.mockReturnValueOnce({ isConnected: false, isInternetReachable: false });
    await renderWithTheme(
      <Screen>
        <Text>Contenido</Text>
      </Screen>,
    );
    expect(screen.getByText('Sin conexión · ves lo último que cargamos')).toBeOnTheScreen();
    expect(screen.getByText('Contenido')).toBeOnTheScreen();
  });

  it('con conexión, Screen no la muestra', async () => {
    await renderWithTheme(
      <Screen>
        <Text>Contenido</Text>
      </Screen>,
    );
    expect(screen.queryByText('Sin conexión · ves lo último que cargamos')).toBeNull();
  });
});

describe('SwitchRow', () => {
  function Sample() {
    const [on, setOn] = useState(true);
    return (
      <SwitchRow title="Mi dinero" subtitle="Cuando te pagamos" value={on} onValueChange={setOn} />
    );
  }

  it('se lee como un interruptor y la fila entera lo cambia', async () => {
    await renderWithTheme(<Sample />);
    const row = screen.getByRole('switch', { name: 'Mi dinero' });
    expect(row).toBeChecked();
    await fireEvent.press(row);
    expect(screen.getByRole('switch', { name: 'Mi dinero' })).not.toBeChecked();
  });
});

describe('Tema y tamaño de letra guardados', () => {
  function Probe() {
    const { scheme, setPreference } = useTheme();
    return (
      <>
        <NativeText testID="scheme">{scheme}</NativeText>
        <NativeText onPress={() => setPreference('dark')}>oscuro</NativeText>
      </>
    );
  }

  beforeEach(() => {
    mockedUseNetInfo.mockClear();
  });

  it('elegir un tema lo guarda en el teléfono y al abrir otra vez sale ese', async () => {
    const first = await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('scheme')).toHaveTextContent('light');
    await fireEvent.press(screen.getByText('oscuro'));
    expect(await SecureStore.getItemAsync('billete.theme')).toBe('dark');
    await first.unmount();

    // «Abrir la app otra vez»: el primer dibujo ya sale en oscuro.
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('scheme')).toHaveTextContent('dark');
  });

  it('un valor guardado raro se ignora', async () => {
    await SecureStore.setItemAsync('billete.theme', 'rosa');
    await render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('scheme')).toHaveTextContent('light');
  });

  it('los multiplicadores (provisionales) nunca bajan del tamaño del teléfono', () => {
    expect(fontScaleFactor('system', 1.5)).toBeNull();
    expect(fontScaleFactor('xlarge', 1)).toBe(1.3);
    expect(fontScaleFactor('large', 1)).toBe(1.15);
    expect(fontScaleFactor('normal', 2)).toBe(2);
  });

  it('con «Muy grande», Text calcula el tamaño y el teléfono no lo vuelve a escalar', async () => {
    await render(
      <ThemeProvider initialPreference="light" initialFontScale="xlarge">
        <Text variant="body">Hola</Text>
      </ThemeProvider>,
    );
    const factor = fontScaleFactor('xlarge', Dimensions.get('window').fontScale) ?? 1;
    const text = screen.getByText('Hola');
    expect(StyleSheet.flatten(text.props.style)).toMatchObject({
      fontSize: Math.round(17 * factor),
    });
    expect(text.props.allowFontScaling).toBe(false);
  });

  it('«Igual que en mi teléfono» deja que el teléfono decida', async () => {
    await render(
      <ThemeProvider initialPreference="light" initialFontScale="system">
        <Text variant="body">Hola</Text>
      </ThemeProvider>,
    );
    const text = screen.getByText('Hola');
    expect(StyleSheet.flatten(text.props.style as TextStyle | undefined)?.fontSize).toBeUndefined();
    expect(text.props.allowFontScaling).not.toBe(false);
  });
});
