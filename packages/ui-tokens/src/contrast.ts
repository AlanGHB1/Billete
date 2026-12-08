import type { ColorToken, Palette } from './colors';

/**
 * Contraste WCAG 2.x entre colores de la paleta. Lo usan los tests (y puede usarlo el catálogo).
 * Acepta `#RRGGBB` y `rgba(r,g,b,a)`. Los colores con transparencia se mezclan sobre su fondo.
 */

type Rgba = readonly [number, number, number, number];
type Rgb = readonly [number, number, number];

export function parseColor(color: string): Rgba {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) {
    const [, r = '', g = '', b = ''] = hex;
    return [parseInt(r, 16), parseInt(g, 16), parseInt(b, 16), 1];
  }
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(color);
  const parts = rgba?.[1]?.split(',').map((part) => Number(part.trim())) ?? [];
  if (parts.length === 3 || parts.length === 4) {
    const [r = NaN, g = NaN, b = NaN, a = 1] = parts;
    const channelsOk = [r, g, b].every((n) => Number.isFinite(n) && n >= 0 && n <= 255);
    if (channelsOk && Number.isFinite(a) && a >= 0 && a <= 1) {
      return [r, g, b, a];
    }
  }
  throw new Error(`Color no reconocido: ${color}`);
}

/** Mezcla `top` (con su transparencia) sobre una pila de fondos, de arriba hacia abajo. */
export function flatten(top: string, ...backgrounds: string[]): Rgb {
  const layers = [top, ...backgrounds].map(parseColor);
  const base = layers.at(-1);
  if (!base || base[3] !== 1) {
    throw new Error('El último fondo tiene que ser opaco.');
  }
  let result: Rgb = [base[0], base[1], base[2]];
  for (let i = layers.length - 2; i >= 0; i--) {
    const [r, g, b, a] = layers[i] as Rgba;
    result = [
      r * a + result[0] * (1 - a),
      g * a + result[1] * (1 - a),
      b * a + result[2] * (1 - a),
    ];
  }
  return result;
}

function luminance([r, g, b]: Rgb): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/**
 * Contraste entre un texto y su fondo. `backgrounds` va de arriba hacia abajo y el último
 * tiene que ser opaco: `contrast(link, selected, surface)` = enlace sobre la pestaña activa.
 */
export function contrast(foreground: string, ...backgrounds: string[]): number {
  const bg = flatten(backgrounds[0] ?? '#FFFFFF', ...backgrounds.slice(1));
  const fgRgb = flatten(foreground, `rgba(${bg.join(',')},1)`);
  const l1 = luminance(fgRgb);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Mínimos WCAG AA. Texto grande = 24 px normal o 18,66 px en negrita. */
export const AA = { text: 4.5, largeText: 3 } as const;

/**
 * Texto sobre fondo, tal como se usa en las pantallas. `on` va de arriba hacia abajo y termina
 * en un fondo sólido (los colores con transparencia se ven sobre lo que tienen debajo).
 */
export interface TextPair {
  name: string;
  fg: ColorToken;
  /** Fondos, de arriba hacia abajo; el último es sólido. */
  on: readonly ColorToken[];
}

export const TEXT_PAIRS: readonly TextPair[] = [
  { name: 'text / bg', fg: 'text', on: ['bg'] },
  { name: 'text / surface', fg: 'text', on: ['surface'] },
  { name: 'text / cardBase', fg: 'text', on: ['cardBase'] },
  {
    name: 'text / selected (botón suave, pestaña activa)',
    fg: 'text',
    on: ['selected', 'surface'],
  },
  { name: 'text2 / bg', fg: 'text2', on: ['bg'] },
  { name: 'text2 / surface', fg: 'text2', on: ['surface'] },
  { name: 'text2 / cardBase', fg: 'text2', on: ['cardBase'] },
  // Pestañas inactivas. Sobre `selected` (pestaña activa, botón suave) va `text` o `link`, nunca
  // `text2`: en oscuro queda en 4,3:1.
  { name: 'text2 / tabBar', fg: 'text2', on: ['tabBar', 'bg'] },
  { name: 'onAction / action', fg: 'onAction', on: ['action'] },
  { name: 'onAction / actionHover', fg: 'onAction', on: ['actionHover'] },
  { name: 'onAction / actionPressed', fg: 'onAction', on: ['actionPressed'] },
  { name: 'link / bg', fg: 'link', on: ['bg'] },
  { name: 'link / surface', fg: 'link', on: ['surface'] },
  { name: 'link / selected', fg: 'link', on: ['selected', 'surface'] },
  { name: 'money / bg', fg: 'money', on: ['bg'] },
  { name: 'money / surface', fg: 'money', on: ['surface'] },
  { name: 'money / cardBase', fg: 'money', on: ['cardBase'] },
  { name: 'money / moneySoft (ficha)', fg: 'money', on: ['moneySoft', 'surface'] },
  { name: 'pending / pendingSoft', fg: 'pending', on: ['pendingSoft', 'surface'] },
  { name: 'danger / bg', fg: 'danger', on: ['bg'] },
  { name: 'danger / surface', fg: 'danger', on: ['surface'] },
  { name: 'danger / dangerSoft', fg: 'danger', on: ['dangerSoft', 'surface'] },
  { name: 'onDanger / danger', fg: 'onDanger', on: ['danger'] },
];

/** Contraste de un par de texto y fondo en una paleta. */
export function textPairContrast(palette: Palette, pair: TextPair): number {
  return contrast(palette[pair.fg], ...pair.on.map((token) => palette[token]));
}
