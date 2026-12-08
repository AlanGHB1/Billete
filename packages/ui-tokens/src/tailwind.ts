import { COLOR_TOKENS, type ColorToken } from './colors';
import { cssVarName, kebab } from './css';
import { radii } from './layout';
import { typography } from './typography';

/**
 * Tema de Tailwind armado desde los tokens, para el panel (Tailwind) y la app (NativeWind).
 *
 * - Colores: cada uno apunta a su variable CSS (`bg-surface` → `var(--color-surface)`), así el
 *   modo oscuro cambia solo con las variables. **Reemplaza** la paleta por defecto de Tailwind:
 *   `bg-blue-500` no existe; solo hay tokens (CLAUDE.md §5: ningún hex directo).
 * - Tamaños de letra: `text-display`, `text-body`… con su interlineado y peso.
 * - Radios: `rounded-field`, `rounded-card`…
 * - Espacios: los de Tailwind por defecto (múltiplos de 4), que coinciden con `space`.
 */

/** `cardBase` → `card-base`, `text2` → `text-2`: el nombre de la clase. */
export function tailwindColorName(token: ColorToken): string {
  return cssVarName(token).replace(/^--color-/, '');
}

export const tailwindColors: Record<string, string> = {
  transparent: 'transparent',
  current: 'currentColor',
  ...Object.fromEntries(
    COLOR_TOKENS.map((token) => [tailwindColorName(token), `var(${cssVarName(token)})`]),
  ),
};

export const tailwindFontSize = Object.fromEntries(
  Object.entries(typography).map(([name, style]) => [
    kebab(name),
    [`${style.fontSize}px`, { lineHeight: `${style.lineHeight}px`, fontWeight: style.fontWeight }],
  ]),
) as Record<string, [string, { lineHeight: string; fontWeight: string }]>;

export const tailwindBorderRadius: Record<string, string> = {
  none: '0px',
  checkbox: `${radii.checkbox}px`,
  field: `${radii.field}px`,
  tile: `${radii.tile}px`,
  card: `${radii.card}px`,
  'card-large': `${radii.cardLarge}px`,
  full: '9999px',
};

export const tailwindTheme = {
  colors: tailwindColors,
  fontSize: tailwindFontSize,
  borderRadius: tailwindBorderRadius,
};
