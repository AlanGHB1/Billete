/**
 * Paleta **Luma** en claro y en oscuro (CLAUDE.md §5 y mapa › «Paletas de color»).
 * Misma familia en los dos modos; solo cambia la luminosidad.
 *
 * Colores con función fija (no mezclar):
 * - `money`: **solo dinero** (montos, «+$», «Te pagamos», barra hacia el mínimo).
 * - `action`: botones, selección. `link`: enlaces.
 * - `pending`: «en camino» o lleno.
 * - `danger`: errores y acciones destructivas.
 *
 * Ningún componente usa un hex directo: siempre un token.
 * «Derivado» = el diseño no da el valor; se tomó el mismo patrón que otro token (ver comentario).
 * «AA» = oscurecido respecto del mapa para llegar a 4,5:1 (docs/decisiones.md, 2026-12-07).
 */

export const COLOR_TOKENS = [
  // Base
  'bg',
  'surface',
  'cardBase',
  'text',
  'text2',
  'separator',
  // Funcionales
  'action',
  'actionHover',
  'actionPressed',
  'onAction',
  'link',
  'money',
  'moneySoft',
  'pending',
  'pendingSoft',
  'danger',
  'onDanger',
  'dangerSoft',
  // Detalles
  'selected',
  'fill',
  'tabBar',
  'chipEmv',
  'notificationDot',
  'scrim',
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ColorScheme = 'light' | 'dark';
export type Palette = Record<ColorToken, string>;

export const colors: Record<ColorScheme, Palette> = {
  light: {
    bg: '#F4F3F8', // sólido
    surface: '#FFFFFF', // burbuja
    cardBase: '#F7F5FB',
    text: '#1E1E1E',
    text2: 'rgba(30,30,30,0.64)', // AA (mapa: .56)
    separator: 'rgba(30,30,30,0.10)',

    action: '#3E3A52',
    actionHover: '#4A4562',
    actionPressed: '#35314A',
    onAction: '#FFFFFF',
    link: '#6B5B95',
    money: '#326D4A', // AA también sobre moneySoft (mapa: #3F8A5E). Provisional: se puede revisar
    moneySoft: '#D0E2D6', // fondo de «+$4.20 esta semana» (medido en el mapa: pastel menta)
    pending: '#876110', // texto «en camino». AA (mapa: #9A6F12)
    pendingSoft: '#F4E7BE', // fondo «en camino»
    danger: '#AE413D', // AA (mapa: #B4433F)
    onDanger: '#FFFFFF',
    dangerSoft: '#F6DEDB',

    selected: 'rgba(226,212,247,0.8)', // lila: pestaña activa, paso hecho, botón suave. Encima: text o link, no text2
    fill: 'rgba(30,30,30,0.10)', // relleno neutro: paso siguiente (medido en el mapa)
    tabBar: 'rgba(255,255,255,0.72)',
    chipEmv: '#EDE7F6',
    notificationDot: '#E08A8A',
    scrim: 'rgba(30,30,30,0.5)', // velo de los recorridos (mapa: gris sobre la pantalla); derivado de text
  },
  dark: {
    bg: '#1A191E',
    surface: '#242329',
    cardBase: '#2A2830',
    text: '#F4F2F8',
    text2: 'rgba(239,236,246,0.6)',
    separator: 'rgba(255,255,255,0.08)',

    action: '#E2D4F7',
    actionHover: '#EADFFA',
    actionPressed: '#D6C5F0',
    onAction: '#1E1E1E',
    link: '#CDB8F0',
    money: '#A6DDB9',
    moneySoft: 'rgba(166,221,185,0.14)', // derivado: mismo patrón que dangerSoft oscuro
    pending: '#F4E7BE',
    pendingSoft: 'rgba(244,231,190,0.14)', // derivado: mismo patrón que dangerSoft oscuro
    danger: '#F2A7A0',
    onDanger: '#1E1E1E',
    dangerSoft: 'rgba(242,167,160,0.14)',

    selected: 'rgba(226,212,247,0.16)',
    fill: 'rgba(255,255,255,0.12)', // medido en el mapa
    tabBar: 'rgba(38,37,43,0.82)',
    chipEmv: '#3A3842',
    notificationDot: '#E08A8A',
    scrim: 'rgba(0,0,0,0.6)', // velo de los recorridos: más denso para que se note sobre el fondo oscuro
  },
};

/**
 * Gradiente de la tarjeta Billetera: va **solo dentro** de la tarjeta y de las burbujas
 * (el fondo de la pantalla es sólido). Cuatro pasteles sobre `cardBase`.
 */
export const walletPastels = {
  lila: '#DEC4F2',
  azul: '#C3D7F2',
  durazno: '#F3DDD1',
  menta: '#D0E2D6',
} as const;

export type WalletPastel = keyof typeof walletPastels;

/** Opacidad de cada pastel según el modo (mapa › «Paletas de color»). */
export const walletPastelOpacity: Record<ColorScheme, Record<WalletPastel, number>> = {
  light: { lila: 0.95, azul: 0.95, durazno: 0.95, menta: 0.9 },
  dark: { lila: 0.38, azul: 0.3, durazno: 0.28, menta: 0.22 },
};

/** `#RRGGBB` + opacidad → `rgba(r,g,b,a)`. */
export function withOpacity(hex: string, opacity: number): string {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match || opacity < 0 || opacity > 1) {
    throw new Error(`withOpacity: valor no válido (${hex}, ${opacity})`);
  }
  const [, r = '', g = '', b = ''] = match;
  return `rgba(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b, 16)},${opacity})`;
}

/** Los cuatro pasteles de la tarjeta ya con la opacidad de cada modo. */
export function walletPastelColors(scheme: ColorScheme): Record<WalletPastel, string> {
  const opacity = walletPastelOpacity[scheme];
  return {
    lila: withOpacity(walletPastels.lila, opacity.lila),
    azul: withOpacity(walletPastels.azul, opacity.azul),
    durazno: withOpacity(walletPastels.durazno, opacity.durazno),
    menta: withOpacity(walletPastels.menta, opacity.menta),
  };
}

/** Avatar sin foto: degradado de durazno a lila (mapa › «Avatar → #E2D4F7»). */
export const avatarGradient = ['#F3DDD1', '#E2D4F7'] as const;
