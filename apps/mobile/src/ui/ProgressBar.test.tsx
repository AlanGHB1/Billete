import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('anuncia qué mide y cuánto lleva', async () => {
    await renderWithTheme(
      <ProgressBar progress={0.37} accessibilityLabel="Llevas $3.70 de $10.00" />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Llevas $3.70 de $10.00' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 37 });
  });

  it('recorta lo que se sale de 0 a 1', async () => {
    await renderWithTheme(
      <>
        <ProgressBar progress={3} accessibilityLabel="arriba" />
        <ProgressBar progress={-1} accessibilityLabel="abajo" />
        <ProgressBar progress={Number.NaN} accessibilityLabel="nada" />
      </>,
    );
    expect(screen.getByRole('progressbar', { name: 'arriba' })).toHaveAccessibilityValue({
      now: 100,
    });
    expect(screen.getByRole('progressbar', { name: 'abajo' })).toHaveAccessibilityValue({ now: 0 });
    expect(screen.getByRole('progressbar', { name: 'nada' })).toHaveAccessibilityValue({ now: 0 });
  });
});
