import { create } from 'zustand';
import type { TourId, TourStepDef } from './tours';

/** Un paso con su pantalla ya resuelta. Sin dirección, el paso se enseña donde se esté. */
export interface ResolvedStep extends TourStepDef {
  href: string | null;
}

export interface ActiveTour {
  id: TourId;
  steps: readonly ResolvedStep[];
  index: number;
}

interface TourState {
  tour: ActiveTour | null;
  start: (tour: ActiveTour) => void;
  goTo: (index: number) => void;
  end: () => void;
}

/**
 * El recorrido en marcha (estado de UI, solo en memoria: al cerrar la app se olvida). Lo pone en
 * marcha `features/recorridos`; vive en `lib` para que la flecha de desarrollo pueda cortarlo.
 */
export const useTourStore = create<TourState>((set) => ({
  tour: null,
  start: (tour) => set({ tour }),
  goTo: (index) =>
    set(({ tour }) =>
      tour && index >= 0 && index < tour.steps.length ? { tour: { ...tour, index } } : {},
    ),
  end: () => set({ tour: null }),
}));
