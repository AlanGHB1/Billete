import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../test-utils';
import { Skeleton, SkeletonGroup } from './Skeleton';
import { WalletCard } from './WalletCard';

describe('Skeleton', () => {
  it('el grupo se anuncia como una sola cosa que está cargando', async () => {
    await renderWithTheme(
      <SkeletonGroup label="Cargando trabajos…">
        <Skeleton className="h-6 w-32" />
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(screen.getByLabelText('Cargando trabajos…')).toBeBusy();
  });

  it('la Billetera sin saldo no inventa un monto', async () => {
    await renderWithTheme(<WalletCard title="Tu Billetera" label="Tu dinero" />);
    expect(screen.getByText('Tu dinero')).toBeOnTheScreen();
    expect(screen.queryByText(/\$/)).toBeNull();
  });
});
