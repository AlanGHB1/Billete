import type { ThemePref } from '@billete/shared';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { ThemeProvider } from './theme';

/** Renderiza dentro del tema, como en la app. Solo para tests. */
export function renderWithTheme(ui: ReactElement, preference: ThemePref = 'light') {
  return render(<ThemeProvider initialPreference={preference}>{ui}</ThemeProvider>);
}
