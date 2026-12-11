import '../lib/i18n';
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as ReactNative from 'react-native';
import { renderWithTheme } from '../test-utils';
import { useTheme } from '../theme';
import { ThemeToggle } from './ThemeToggle';

/** Enseña el modo que se ve ahora, para comprobar que la app cambia de verdad. */
function SchemeProbe() {
  const { scheme } = useTheme();
  return <Text testID="scheme">{scheme}</Text>;
}

describe('ThemeToggle', () => {
  it('cada toque pasa a otro modo: como el teléfono → claro → oscuro → como el teléfono', async () => {
    // El teléfono está en oscuro.
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    await renderWithTheme(
      <>
        <ThemeToggle />
        <SchemeProbe />
      </>,
      'system',
    );
    const button = (name: RegExp) => screen.getByRole('button', { name });

    expect(button(/^Tema: Como el teléfono\. Toca para cambiar a Claro/)).toBeOnTheScreen();
    expect(screen.getByTestId('scheme')).toHaveTextContent('dark');

    await fireEvent.press(button(/^Tema:/));
    expect(button(/^Tema: Claro\. Toca para cambiar a Oscuro/)).toBeOnTheScreen();
    expect(screen.getByTestId('scheme')).toHaveTextContent('light');

    await fireEvent.press(button(/^Tema:/));
    expect(button(/^Tema: Oscuro\. Toca para cambiar a Como el teléfono/)).toBeOnTheScreen();
    expect(screen.getByTestId('scheme')).toHaveTextContent('dark');

    await fireEvent.press(button(/^Tema:/));
    expect(button(/^Tema: Como el teléfono/)).toBeOnTheScreen();
  });
});
