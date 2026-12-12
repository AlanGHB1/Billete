import type { PayoutFailureCode, PayoutMethod } from '@billete/shared';
import { PAYOUT_FAILURE_CODES } from '@billete/shared';

/**
 * Ayudas de presentación de Mi dinero. **Nada de dinero aquí**: los montos se muestran tal cual
 * los da la API con `formatMoney` / `MoneyText` (CLAUDE.md §0.3). Solo fechas y claves de texto.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Fecha del día en la zona de la persona, a medianoche (para comparar «hoy» y «ayer»). */
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export type RelativeDay = 'today' | 'yesterday' | 'other';

export function relativeDay(iso: string, now: Date): RelativeDay {
  const diff = Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY_MS);
  if (diff === 0) return 'today';
  if (diff === 1) return 'yesterday';
  return 'other';
}

const dayMonth = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' });
const weekdayDay = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' });
const hourMinute = new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit' });

/** «12 de octubre». */
export function formatDayMonth(iso: string): string {
  return dayMonth.format(new Date(iso));
}

/** «jueves 17» (S5·→: «A más tardar el jueves 17»). */
export function formatWeekdayDay(iso: string): string {
  return weekdayDay.format(new Date(iso)).replace(',', '');
}

/** «10:30 a. m.». */
export function formatTime(iso: string): string {
  return hourMinute.format(new Date(iso));
}

/** Los textos de llegada que conoce esta versión de la app (`etaTextKey` de la API). */
export const ETA_KEYS = ['eta_one_to_two_days', 'eta_minutes'] as const;
export type EtaKey = (typeof ETA_KEYS)[number];

/**
 * La API manda `payouts:eta_one_to_two_days`; el texto vive en `dinero:eta.*`. Una clave nueva
 * que esta versión no conoce devuelve `null` y la pantalla no muestra el plazo (no se inventa).
 */
export function etaKey(apiKey: string | null | undefined): EtaKey | null {
  if (!apiKey) return null;
  const bare = apiKey.replace(/^payouts:/, '');
  return ETA_KEYS.find((key) => key === bare) ?? null;
}

export function failureCode(code: string | null | undefined): PayoutFailureCode {
  return PAYOUT_FAILURE_CODES.find((known) => known === code) ?? 'unknown';
}

/** Tipo de documento para los textos de «Tus datos» (`cedula` o genérico). */
export type DocumentLabel = 'cedula' | 'other';

/**
 * El tipo lo decide la API (`kyc.documentType`). Antes de guardarlos no lo manda, así que se
 * toma del país: en Venezuela, cédula (el mapa). PROVISIONAL, ligado a la pregunta abierta #19.
 */
export function documentLabel(
  documentType: string | null | undefined,
  countryCode: string | null | undefined,
): DocumentLabel {
  if (documentType) return documentType === 'cedula' ? 'cedula' : 'other';
  return countryCode === 'VE' ? 'cedula' : 'other';
}

export const METHOD_FIX_KEY: Record<PayoutMethod, 'payout.fixPaypal' | 'payout.fixBinance'> = {
  paypal: 'payout.fixPaypal',
  binance: 'payout.fixBinance',
};
