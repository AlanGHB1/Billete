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
  it('empieza como el teléfono y cada toque alterna entre claro y oscuro', async () => {
    // El teléfono está en oscuro.
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    await renderWithTheme(
      <>
        <ThemeToggle />
        <SchemeProbe />
      </>,
      'system',
    );
    const toggle = () => screen.getByRole('button', { name: /^Tema:/ });

    expect(toggle()).toHaveAccessibleName('Tema: Oscuro. Toca para cambiar a Claro.');
    expect(screen.getByTestId('scheme')).toHaveTextContent('dark');

    await fireEvent.press(toggle());
    expect(toggle()).toHaveAccessibleName('Tema: Claro. Toca para cambiar a Oscuro.');
    expect(screen.getByTestId('scheme')).toHaveTextContent('light');

    await fireEvent.press(toggle());
    expect(toggle()).toHaveAccessibleName('Tema: Oscuro. Toca para cambiar a Claro.');
    expect(screen.getByTestId('scheme')).toHaveTextContent('dark');
  });
});
