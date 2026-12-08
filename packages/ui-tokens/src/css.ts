import { COLOR_TOKENS, colors, type ColorScheme, type ColorToken } from './colors';

/** `largeTitle` → `large-title`, `title1` → `title-1`, `text2` → `text-2`. */
export function kebab(name: string): string {
  return name.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
}

/** `cardBase` → `--color-card-base`, `text2` → `--color-text-2` (nombres del CLAUDE.md §5). */
export function cssVarName(token: ColorToken): string {
  return `--color-${kebab(token)}`;
}

/**
 * Las variables de un modo: `{ '--color-bg': '#F4F3F8', … }`.
 * La app las pone en la raíz con `vars()` de NativeWind; el panel, con `cssVariables()`.
 */
export function themeVariables(scheme: ColorScheme): Record<string, string> {
  return Object.fromEntries(
    COLOR_TOKENS.map((token) => [cssVarName(token), colors[scheme][token]]),
  );
}

function declarations(scheme: ColorScheme, indent: string): string {
  return Object.entries(themeVariables(scheme))
    .map(([name, value]) => `${indent}${name}: ${value};`)
    .join('\n');
}

/**
 * Hoja de variables CSS con los dos modos. Para el panel (Next.js) y para cualquier web.
 * Claro por defecto; oscuro con el sistema o forzado con `data-theme`.
 */
export function cssVariables(): string {
  return [
    `:root, [data-theme='light'] {\n${declarations('light', '  ')}\n}`,
    `[data-theme='dark'] {\n${declarations('dark', '  ')}\n}`,
    `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme='light']) {\n${declarations('dark', '    ')}\n  }\n}`,
  ].join('\n\n');
}
