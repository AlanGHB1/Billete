/**
 * Solo rutas internas de la app («/trabajo/123»): nunca otra web ni otro esquema. Si alguien
 * fabrica un enlace con `returnTo=https://…` o `//otra.web`, se ignora (CLAUDE.md §13).
 */
const INTERNAL_PATH = /^\/(?!\/)[A-Za-z0-9\-_/]*$/;

export function safeReturnTo(value: string | string[] | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  return INTERNAL_PATH.test(value) ? value : undefined;
}

/**
 * Parámetros de ruta de S0c y S0d: a dónde volver y cómo se llama ese sitio.
 * `type` y no `interface`: `useLocalSearchParams` necesita un objeto de textos indexable.
 */
export type ReturnToParams = { returnTo?: string; returnLabel?: string };

/** Lee `returnTo` y `returnLabel` de la ruta, ya validados. Sin destino válido, no hay etiqueta. */
export function readReturnTo(params: ReturnToParams): { path: string; label: string } | undefined {
  const path = safeReturnTo(params.returnTo);
  const label = typeof params.returnLabel === 'string' ? params.returnLabel.trim() : '';
  return path && label ? { path, label: label.slice(0, 80) } : undefined;
}
