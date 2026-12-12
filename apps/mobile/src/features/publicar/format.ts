import type { SubmissionStatus } from '@billete/shared';
import type { TFunction } from 'i18next';
import type { StatusTone } from '../../ui';

/**
 * Formatos de Publicar. Las fechas llegan en UTC y se muestran en la zona del teléfono
 * (CLAUDE.md §4). El dinero va siempre con `formatMoney` (`MoneyText`).
 */

const dayMonthFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long' });
const timeFormatter = new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit' });

/** «19 de diciembre». */
export const formatDayMonth = (iso: string) => dayMonthFormatter.format(new Date(iso));

/** «6:12 p. m.». */
export const formatTime = (iso: string) => timeFormatter.format(new Date(iso));

const localDay = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/** `today` / `yesterday` según el día del teléfono; si no, `null` (se muestra la fecha). */
export function relativeDay(iso: string, now: Date = new Date()): 'today' | 'yesterday' | null {
  const date = new Date(iso);
  if (localDay(date) === localDay(now)) return 'today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  return localDay(date) === localDay(yesterday) ? 'yesterday' : null;
}

export const sameLocalDay = (a: string, b: string) =>
  localDay(new Date(a)) === localDay(new Date(b));

/** «1 min» o «45 s», para «Mira cómo se hace · 1 min». */
export function formatDuration(t: TFunction<'publicar'>, seconds: number): string {
  if (seconds < 60) return t('explainer.seconds', { count: seconds });
  return t('explainer.minutes', { count: Math.round(seconds / 60) });
}

/** Texto y color de cada estado del video (docs/estados.md). El texto está en `publicar.json`. */
export const STATUS_TONE: Record<SubmissionStatus, StatusTone> = {
  submitted: 'neutral',
  in_review: 'neutral',
  counting: 'action',
  payable: 'neutral',
  paid: 'money',
  rejected: 'danger',
  appealed: 'neutral',
  rejected_final: 'danger',
};

/** Videos que abren S4·✕ al tocarlos en «Tus videos». */
export const isRejectedStatus = (status: SubmissionStatus) =>
  status === 'rejected' || status === 'appealed' || status === 'rejected_final';
