import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { Button } from './Button';

describe('Button', () => {
  it('es un botón con nombre para el lector de pantalla y responde al toque', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Retirar mi dinero" onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Retirar mi dinero' });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('mientras carga no se puede tocar otra vez (evita retiros dobles)', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Retirar mi dinero" loading onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Retirar mi dinero' });
    expect(button).toBeBusy();
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('deshabilitado tampoco responde', async () => {
    const onPress = jest.fn();
    await renderWithTheme(
      <Button label="Ver detalles" variant="soft" disabled onPress={onPress} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Ver detalles' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
