/**
 * Formatea cantidades (vistas, lugares, videos) como en el mapa: punto de miles.
 * `1000 → "1.000"`, `3400 → "3.400"`, `50000 → "50.000"`.
 *
 * Se arma a mano y no con `Intl`: ningún locale da este formato en todos los motores
 * (`es` no agrupa los números de 4 cifras; `es-419` usa coma). Ver `docs/glosario.md`.
 */
export function formatCount(value: number): string {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError(`formatCount espera un entero y recibió ${value}`);
  }
  const digits = String(Math.abs(value));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return value < 0 ? `−${grouped}` : grouped;
}
