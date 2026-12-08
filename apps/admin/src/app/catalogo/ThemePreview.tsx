import { formatMoney } from '@billete/shared';
import { walletPastelColors, type ColorScheme } from '@billete/ui-tokens';
import common from '../../../locales/es/common.json';
import t from '../../../locales/es/catalogo.json';
import { fill } from '../../lib/text';

const s = t.sample;

/**
 * Degradado de la tarjeta Billetera: los cuatro pasteles sobre `card-base`. Es una aproximación
 * a la del mapa; la definitiva se ajusta al construir `WalletCard` en la app.
 */
function walletBackground(scheme: ColorScheme): string {
  const p = walletPastelColors(scheme);
  return [
    `radial-gradient(circle at 0% 0%, ${p.durazno}, transparent 60%)`,
    `radial-gradient(circle at 100% 0%, ${p.azul}, transparent 60%)`,
    `radial-gradient(circle at 0% 100%, ${p.menta}, transparent 60%)`,
    `radial-gradient(circle at 100% 100%, ${p.lila}, transparent 60%)`,
    'var(--color-card-base)',
  ].join(', ');
}

const buttonBase =
  'inline-flex min-h-14 items-center justify-center rounded-full px-6 text-button outline-offset-2 focus-visible:outline-2 focus-visible:outline-action';

/** Muestra de piezas del mapa en un modo (claro u oscuro), para revisar la paleta junta. */
export function ThemePreview({ scheme }: { scheme: ColorScheme }) {
  return (
    <div data-theme={scheme} className="flex flex-col gap-4 rounded-card-large bg-bg p-4 text-text">
      <p className="text-footnote text-text-2">{scheme === 'light' ? common.light : common.dark}</p>

      {/* Tarjeta Billetera (S1, S5) */}
      <div
        className="flex flex-col gap-6 rounded-card p-6"
        style={{ background: walletBackground(scheme) }}
      >
        <p className="text-headline">{s.walletTitle}</p>
        <div className="flex flex-col gap-1">
          <p className="text-footnote text-text-2">{s.walletLabel}</p>
          <p className="text-display">{formatMoney(2250)}</p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-money-soft px-3 py-1 text-callout text-money">
              {fill(s.thisWeek, { amount: formatMoney(420, { sign: 'always' }) })}
            </span>
            <span className="rounded-full bg-pending-soft px-3 py-1 text-callout text-pending">
              {fill(s.onTheWay, { amount: formatMoney(1020) })}
            </span>
          </div>
        </div>
      </div>

      {/* Botones: principal, suave, destructivo y enlace */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          className={`${buttonBase} bg-action text-on-action hover:bg-action-hover`}
        >
          {s.primary}
        </button>
        <button type="button" className={`${buttonBase} bg-selected text-text`}>
          {s.soft}
        </button>
        <button type="button" className={`${buttonBase} bg-danger text-on-danger`}>
          {s.danger}
        </button>
        <button type="button" className={`${buttonBase} text-link`}>
          {s.link}
        </button>
      </div>

      {/* Movimientos (S5) */}
      <ul className="flex flex-col rounded-card bg-surface">
        <li className="flex min-h-14 items-center justify-between gap-3 border-b border-separator p-4">
          <span className="flex flex-col">
            <span className="text-headline">{s.earned}</span>
            <span className="text-subhead text-text-2">{s.earnedDetail}</span>
          </span>
          <span className="text-amount text-money">{formatMoney(1240, { sign: 'always' })}</span>
        </li>
        <li className="flex min-h-14 items-center justify-between gap-3 p-4">
          <span className="flex flex-col">
            <span className="text-headline">{s.withdrew}</span>
            <span className="text-subhead text-text-2">{s.withdrewDetail}</span>
          </span>
          <span className="text-amount">{formatMoney(-2000)}</span>
        </li>
      </ul>

      {/* Estados de un video (S4) */}
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-fill px-3 py-1 text-callout">{s.inReview}</span>
        <span className="rounded-full bg-selected px-3 py-1 text-callout text-link">
          {s.counting}
        </span>
        <span className="rounded-full bg-money-soft px-3 py-1 text-callout text-money">
          {s.paid}
        </span>
        <span className="rounded-full bg-danger-soft px-3 py-1 text-callout text-danger">
          {s.rejected}
        </span>
      </div>

      {/* Aviso de error (S5·!) */}
      <p className="rounded-card bg-danger-soft p-4 text-headline text-danger">{s.payoutFailed}</p>
    </div>
  );
}
