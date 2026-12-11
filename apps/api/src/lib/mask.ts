/**
 * Enmascarado de datos sensibles para mostrarlos (CLAUDE.md §13): lo justo para que la persona
 * reconozca su dato, nunca el valor completo.
 */

const DOT = '•';

/** «maria.gonzalez@gmail.com» → «m•••@gmail.com». */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return maskTail(email);
  return `${email.slice(0, 1)}${DOT.repeat(3)}${email.slice(at)}`;
}

/** Deja ver solo los últimos `visible` dígitos: «382914557» → «•••••4557». */
export function maskTail(value: string, visible = 4): string {
  const digits = value.replace(/\D/g, '');
  const source = digits.length > 0 ? digits : value;
  // Siempre se tapan al menos 2 caracteres, aunque el dato sea corto.
  const count = Math.min(visible, Math.max(0, source.length - 2));
  const shown = count > 0 ? source.slice(-count) : '';
  return `${DOT.repeat(Math.max(3, source.length - shown.length))}${shown}`;
}
