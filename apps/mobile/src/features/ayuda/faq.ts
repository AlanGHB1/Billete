import { TOURS, type TourId } from '../../lib/tours';

/**
 * Preguntas de S7. Cada una abre un recorrido guiado sobre la app (`lib/tours.ts`; pasos del mapa
 * A1–A4, L1–L3, P1–P4, R1–R3). Los textos están en `locales/es/ayuda.json`.
 */
const faq = <K extends string>(key: K, tour: TourId) =>
  ({ key, tour, steps: TOURS[tour].steps.length }) as const;

export const FAQ = [
  faq('firstVideo', 'asi-funciona'),
  faq('copyLink', 'copiar-link'),
  faq('whenPaid', 'cuando-me-pagan'),
  faq('rejected', 'video-no-aceptado'),
] as const;

export type FaqKey = (typeof FAQ)[number]['key'];
