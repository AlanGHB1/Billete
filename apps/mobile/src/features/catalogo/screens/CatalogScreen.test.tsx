import '../../../lib/i18n';
import { describe, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../../test-utils';
import { CatalogScreen } from './CatalogScreen';

describe('CatalogScreen', () => {
  it('muestra la Billetera con los montos de ejemplo', async () => {
    await renderWithTheme(<CatalogScreen />);
    expect(screen.getByRole('header', { name: 'Catálogo de diseño' })).toBeOnTheScreen();
    expect(screen.getByText('$22.50')).toBeOnTheScreen();
    expect(screen.getByText('+$4.20 esta semana')).toBeOnTheScreen();
    expect(screen.getByText('$10.20 en camino')).toBeOnTheScreen();
  });

  it('cambia de modo claro a oscuro', async () => {
    await renderWithTheme(<CatalogScreen />, 'light');
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeSelected();

    await fireEvent.press(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Claro' })).not.toBeSelected();
    // La paleta del catálogo pasa a los valores del modo oscuro.
    expect(screen.getByText('#1A191E')).toBeOnTheScreen();
  });

  it('el botón principal muestra que está cargando al tocarlo', async () => {
    await renderWithTheme(<CatalogScreen />);
    const button = screen.getByRole('button', { name: 'Retirar mi dinero' });
    await fireEvent.press(button);
    expect(button).toBeBusy();
  });
});
