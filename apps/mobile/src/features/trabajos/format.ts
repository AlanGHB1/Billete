import { formatMoney } from '@billete/shared';

/**
 * Tarifa como en el mapa: «$2», «$1.50». Sale de `formatMoney` (centavos enteros, sin cuentas):
 * solo se quitan los «.00» de los montos redondos, que en una tarifa sobran.
 */
export function formatRate(rateCents: number): string {
  return formatMoney(rateCents).replace(/\.00$/, '');
}
