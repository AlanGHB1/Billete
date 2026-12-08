import { z } from 'zod';

/** Monedas aceptadas. Todo se paga en USD (CLAUDE.md §12). */
export const CURRENCIES = ['USD'] as const;
export const currencySchema = z.enum(CURRENCIES);
export type Currency = z.infer<typeof currencySchema>;

/**
 * Monto en **centavos enteros**. Nunca float (CLAUDE.md §0.2).
 * Puede ser negativo (entradas del ledger, movimientos de salida).
 */
export const amountCentsSchema = z.int();

/** Monto en centavos mayor que cero (lo que pide un retiro, por ejemplo). */
export const positiveAmountCentsSchema = z.int().positive();

export const moneySchema = z.object({
  amount_cents: amountCentsSchema,
  currency: currencySchema,
});
export type Money = z.infer<typeof moneySchema>;

/** Signo menos tipográfico (U+2212), como en el mapa: «−$20.00». */
const MINUS = '−';

// Solo agrupa la parte entera en dólares (siempre entera: sin float).
const dollarsFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
  useGrouping: true,
});

export interface FormatMoneyOptions {
  /**
   * - `auto` (por defecto): solo los negativos llevan signo → «−$20.00».
   * - `always`: también los positivos → «+$12.40» (movimientos, «esta semana»).
   * El cero nunca lleva signo.
   */
  sign?: 'auto' | 'always';
}

/**
 * Único helper para mostrar dinero (CLAUDE.md §4). Recibe **centavos enteros** y devuelve
 * el formato del mapa: `$22.50`, `$1,234.50`, `+$12.40`, `−$20.00`.
 *
 * El formato es fijo y no depende del idioma del teléfono: así está en el diseño
 * (`docs/glosario.md › Formatos`). La cuenta es con enteros; nunca se divide en float.
 */
export function formatMoney(amountCents: number, options: FormatMoneyOptions = {}): string {
  if (!Number.isSafeInteger(amountCents)) {
    throw new TypeError(`formatMoney espera centavos enteros y recibió ${amountCents}`);
  }
  const abs = Math.abs(amountCents);
  const cents = abs % 100;
  const dollars = (abs - cents) / 100;
  const body = `$${dollarsFormatter.format(dollars)}.${String(cents).padStart(2, '0')}`;

  if (amountCents < 0) return `${MINUS}${body}`;
  if (amountCents > 0 && options.sign === 'always') return `+${body}`;
  return body;
}
