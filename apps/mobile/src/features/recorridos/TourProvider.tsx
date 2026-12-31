import { useRouter } from 'expo-router';
import { useEffect, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BackHandler } from 'react-native';
import { TOURS } from '../../lib/tours';
import { CoachMarkProvider, type CoachMarkParams, type CoachMarkStep } from '../../ui';
import { useTourStore } from '../../lib/tour-store';

/** Adónde vuelve la persona al terminar o saltar un recorrido. */
const END_HREF = { home: '/inicio', help: '/ayuda' } as const;

/**
 * Pone en marcha el recorrido activo sobre las pantallas reales: traduce el paso a la burbuja
 * (`CoachMark`) y mueve entre pantallas al tocar «Siguiente» o «Paso anterior».
 *
 * - Siguiente a otra pantalla: se abre encima (`push`).
 * - Paso anterior en otra pantalla: se vuelve a ella (`dismissTo`).
 * - Terminar o saltar: cierra lo abierto y va a Inicio o a Ayuda, o se queda (según el recorrido).
 * - El botón «Atrás» de Android hace de «Paso anterior» (o de «Saltar» en el primero).
 */
export function TourProvider({ children }: { children: ReactNode }) {
  const tour = useTourStore((s) => s.tour);
  const router = useRouter();
  const { t, i18n } = useTranslation('recorridos');

  const step = useMemo<CoachMarkStep | null>(() => {
    if (!tour) return null;
    const def = tour.steps[tour.index];
    if (!def) return null;
    const { steps, index } = tour;
    const last = index === steps.length - 1;
    // Las claves dependen del recorrido y del paso: se comprueban en recorridos.test.tsx.
    const tr = t as unknown as (key: string, options?: CoachMarkParams) => string;
    const base = `tours.${tour.id}.steps.${def.key}`;

    const finish = () => {
      useTourStore.getState().end();
      const end = TOURS[tour.id].end;
      if (end === 'stay') return;
      // Se cierran las pantallas que abrió el recorrido y la pestaña (Inicio o Ayuda) queda sola:
      // ni R3 «Así funciona» ni la entrada se quedan escondidas debajo.
      if (router.canDismiss()) router.dismissAll();
      router.replace(END_HREF[end]);
    };
    const move = (to: number) => {
      const target = steps[to];
      if (!target) return;
      useTourStore.getState().goTo(to);
      if (!target.href || target.href === def.href) return;
      if (to > index) router.push(target.href);
      else router.dismissTo(target.href);
    };

    return {
      key: `${tour.id}:${index}`,
      targetId: def.target,
      content: (params) => {
        const complete = (def.params ?? []).every((name) => Boolean(params[name]));
        const pick = (field: 'title' | 'body') => {
          const fallback = `${base}.${field}Fallback`;
          return !complete && i18n.exists(`recorridos:${fallback}`) ? fallback : `${base}.${field}`;
        };
        return {
          tourName: tr(`tours.${tour.id}.name`),
          title: tr(pick('title'), params),
          body: tr(pick('body'), params),
          current: index + 1,
          total: steps.length,
          nextLabel: last ? t(TOURS[tour.id].finish) : t('next'),
        };
      },
      onNext: () => (last ? finish() : move(index + 1)),
      onBack: index > 0 ? () => move(index - 1) : undefined,
      onSkip: finish,
    };
  }, [tour, router, t, i18n]);

  useEffect(() => {
    if (!step) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      (step.onBack ?? step.onSkip)();
      return true;
    });
    return () => sub.remove();
  }, [step]);

  return <CoachMarkProvider step={step}>{children}</CoachMarkProvider>;
}
