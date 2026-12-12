/**
 * Preguntas de S7. Cada una abre un recorrido guiado (fase 9): la clave es la del recorrido en
 * `recorrido/[id]` y los pasos son los del mapa (A1–A4, L1–L3, P1–P4, R1–R3). Los textos están
 * en `locales/es/ayuda.json`.
 */
export const FAQ = [
  { key: 'firstVideo', tour: 'asi-funciona', steps: 4 },
  { key: 'copyLink', tour: 'copiar-link', steps: 3 },
  { key: 'whenPaid', tour: 'cuando-me-pagan', steps: 4 },
  { key: 'rejected', tour: 'video-no-aceptado', steps: 3 },
] as const;

export type FaqKey = (typeof FAQ)[number]['key'];
