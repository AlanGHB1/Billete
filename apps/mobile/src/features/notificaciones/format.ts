import {
  formatMoney,
  NOTIFICATION_TYPES,
  type Notification,
  type NotificationType,
} from '@billete/shared';

/**
 * Ayudas de presentación de Notificaciones: enlace seguro, tipo conocido, parámetros del texto y
 * fecha relativa. **Nada de dinero aquí**: el monto llega en centavos de la API y solo se formatea
 * con `formatMoney` (CLAUDE.md §0.3).
 */

/**
 * Solo rutas internas de la app («/trabajo/123»), con la misma regla que `returnTo`: nunca otra web
 * ni otro esquema (`https://…`, `//otra.web`, `billete://…`). Si no vale, la notificación no abre
 * nada (CLAUDE.md §13).
 */
const INTERNAL_PATH = /^\/(?!\/)[A-Za-z0-9\-_/]*$/;

export function internalDeepLink(link: string | null | undefined): string | null {
  if (typeof link !== 'string') return null;
  return INTERNAL_PATH.test(link) ? link : null;
}

/**
 * El tipo, si esta versión de la app lo conoce. La API lo manda como texto libre a propósito: una
 * app vieja muestra un texto genérico con un tipo nuevo, en vez de romperse.
 */
export function knownType(type: string): NotificationType | null {
  return NOTIFICATION_TYPES.find((known) => known === type) ?? null;
}

/** Métodos de cobro con nombre propio («Tu dinero llegó a PayPal»). */
const METHODS = ['paypal', 'binance'] as const;
export type KnownMethod = (typeof METHODS)[number];

export function knownMethod(value: unknown): KnownMethod | null {
  return METHODS.find((method) => method === value) ?? null;
}

/**
 * Valores para los textos de `notifications:types.*`: los `params` de la API tal cual, más
 * `amount` ya formateado desde `amountCents`. `method` se traduce en la pantalla.
 */
export function textParams(params: Notification['params']): Record<string, string | number> {
  const values: Record<string, string | number> = { ...params };
  if (typeof params.amountCents === 'number') values.amount = formatMoney(params.amountCents);
  return values;
}

export type RelativeTime =
  | { kind: 'now' }
  | { kind: 'minutes'; count: number }
  | { kind: 'hours'; count: number }
  | { kind: 'yesterday' }
  | { kind: 'date'; label: string };

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Medianoche del día en la zona de la persona (para «ayer»). */
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const dayMonthShort = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

/** «12 oct». */
export function formatDayMonthShort(date: Date): string {
  return dayMonthShort.format(date).replace('.', '');
}

/**
 * Cuándo llegó, como en el mapa: «Hace 10 min», «Hace 2 h», «Ayer», «12 oct». Una fecha del futuro
 * (reloj del teléfono atrasado) cuenta como «Ahora».
 */
export function relativeTime(iso: string, now: Date): RelativeTime {
  const date = new Date(iso);
  const diff = now.getTime() - date.getTime();
  if (diff < MINUTE_MS) return { kind: 'now' };
  if (diff < HOUR_MS) return { kind: 'minutes', count: Math.floor(diff / MINUTE_MS) };
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (days === 0) return { kind: 'hours', count: Math.floor(diff / HOUR_MS) };
  if (days === 1) return { kind: 'yesterday' };
  return { kind: 'date', label: formatDayMonthShort(date) };
}
