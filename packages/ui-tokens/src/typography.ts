/**
 * Escala tipográfica. Fuente del sistema (SF Pro en iOS, Roboto en Android): sin `fontFamily`.
 *
 * Tamaños en pt, **medidos de las capturas del mapa a 3×** (altura de mayúsculas ÷ 0,7046,
 * descontando el suavizado). Coinciden con la escala de iOS salvo `display`, `amount` y `button`.
 * Margen de error: ±1 pt. Si llegan los archivos fuente del prototipo, se ajustan aquí.
 *
 * Todos escalan con el tamaño de letra del sistema (`allowFontScaling`): son el punto de partida,
 * no un tope. Nunca se usa `height` fijo en un contenedor con texto (CLAUDE.md §5).
 */

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export type FontWeight = (typeof fontWeights)[keyof typeof fontWeights];

export interface TextStyleToken {
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
}

export const typography = {
  /** Monto grande de la Billetera: «$22.50». */
  display: { fontSize: 42, lineHeight: 48, fontWeight: fontWeights.bold },
  /** Título de pantalla: «Hola, María», «Mi dinero». */
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: fontWeights.bold },
  /** Título de hoja: «Pega el link de tu video». */
  title1: { fontSize: 28, lineHeight: 34, fontWeight: fontWeights.bold },
  /** Título de sección: «Tu siguiente paso», «Movimientos». */
  title2: { fontSize: 22, lineHeight: 28, fontWeight: fontWeights.bold },
  /** Título dentro de una tarjeta: «Sube tu video». */
  title3: { fontSize: 20, lineHeight: 25, fontWeight: fontWeights.bold },
  /** Texto de botón principal: «Subir mi video». */
  button: { fontSize: 19, lineHeight: 24, fontWeight: fontWeights.semibold },
  /** Monto en una fila: «+$12.40». */
  amount: { fontSize: 18, lineHeight: 23, fontWeight: fontWeights.semibold },
  /** Título de fila: «Streamer de Warzone», «Ganaste». */
  headline: { fontSize: 17, lineHeight: 22, fontWeight: fontWeights.semibold },
  /** Texto normal. */
  body: { fontSize: 17, lineHeight: 22, fontWeight: fontWeights.regular },
  /** Fichas y etiquetas de pasos: «+$4.20 esta semana», «Publica». */
  callout: { fontSize: 16, lineHeight: 21, fontWeight: fontWeights.semibold },
  /** Subtítulo de fila y notas: «3 videos · ganaste $18.60». */
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: fontWeights.regular },
  /** Etiqueta pequeña: «Tu dinero» sobre el monto. */
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: fontWeights.regular },
  /** Etiquetas de la barra de pestañas. */
  caption: { fontSize: 12, lineHeight: 16, fontWeight: fontWeights.medium },
} as const satisfies Record<string, TextStyleToken>;

export type TypographyToken = keyof typeof typography;
