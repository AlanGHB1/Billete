/**
 * Espacios, radios y tamaños, en pt. Medidos de las capturas del mapa a 3× (±1 pt).
 */

/** Escala de espacios: múltiplos de 4. */
export const space = {
  0: 0,
  0.5: 2,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

/** Espacios con nombre, para que las pantallas se vean iguales. */
export const layout = {
  /** Margen lateral de la pantalla. */
  screenPadding: 16,
  /** Relleno interno de una burbuja o fila. */
  bubblePadding: 16,
  /** Relleno interno de la tarjeta Billetera. */
  walletPadding: 24,
  /** Entre el final de un bloque y el título de la sección siguiente. */
  sectionGap: 32,
  /** Entre el título de una sección y su contenido. */
  sectionTitleGap: 16,
} as const;

export const radii = {
  /** Casilla de verificación. */
  checkbox: 6,
  /** Campo de texto, casilla del código, prefijo del teléfono. */
  field: 14,
  /** Icono cuadrado de un trabajo (estilo icono de app). */
  tile: 16,
  /** Tarjeta Billetera y burbujas de lista. */
  card: 24,
  /** Burbuja destacada («Tu siguiente paso»). */
  cardLarge: 28,
  /** Botones, fichas, barra de pestañas, círculos. */
  pill: 999,
} as const;

/** Tamaños mínimos. Se usan como `minHeight`, nunca como `height` si hay texto adentro. */
export const sizes = {
  /** Área táctil mínima (CLAUDE.md §0.8). */
  touchMin: 44,
  /** Botón principal y botones de Apple/Google. */
  button: 56,
  /** Campo de texto. */
  field: 54,
  /** Casilla del código de 6 dígitos. */
  otpCell: 58,
  /** Lado de la casilla de verificación (su área táctil es la fila completa, ≥ 44). */
  checkbox: 24,
  /** Avatar, campana, botón atrás y cerrar. */
  iconButton: 44,
  /** Círculo de cada paso de «Tu siguiente paso». */
  stepCircle: 36,
  /** Barra de pestañas. */
  tabBar: 62,
  /** Icono de trabajo grande («Tu siguiente paso», detalle). */
  tileLarge: 72,
  /** Icono de trabajo en filas («Tus trabajos»). */
  tileMedium: 56,
} as const;
