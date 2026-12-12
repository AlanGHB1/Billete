import { formatPhone } from '@billete/shared';

/**
 * «+584125550134» → «+58 412 ••• 0134» (S6f). Deja el prefijo, el primer grupo y los 4 últimos
 * dígitos: la persona reconoce su número sin que se lea entero por encima del hombro.
 */
export function maskPhone(phoneE164: string): string {
  const last4 = phoneE164.slice(-4);
  const parts = formatPhone(phoneE164).split(/[\s-]+/);
  return parts.length >= 3 ? `${parts[0]} ${parts[1]} ••• ${last4}` : `••• ${last4}`;
}

/** Fecha larga en español: «15 de octubre de 2026», en la zona del teléfono (CLAUDE.md §4). */
export function formatLongDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    date,
  );
}
