import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { Chip } from './Chip';

describe('Chip', () => {
  it('anuncia si está elegida: el color no es lo único que informa', async () => {
    await renderWithTheme(
      <>
        <Chip label="Todos" selected />
        <Chip label="Recortar videos" />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Todos' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Recortar videos' })).not.toBeSelected();
  });

  it('responde al toque', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Chip label="Editar videos" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Editar videos' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
