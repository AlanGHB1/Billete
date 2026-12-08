import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { MoneyText } from './MoneyText';

describe('MoneyText', () => {
  it('muestra los centavos con el formato del mapa', async () => {
    await renderWithTheme(<MoneyText cents={2250} />);
    expect(screen.getByText('$22.50')).toBeOnTheScreen();
  });

  it('lo ganado lleva «+» y lo que sale, el signo menos tipográfico', async () => {
    await renderWithTheme(
      <>
        <MoneyText cents={1240} sign="always" tone="money" />
        <MoneyText cents={-2000} />
      </>,
    );
    expect(screen.getByText('+$12.40')).toBeOnTheScreen();
    expect(screen.getByText('−$20.00')).toBeOnTheScreen();
  });
});
