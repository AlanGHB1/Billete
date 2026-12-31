import type { JobListItem, JobSummary, MyJob } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSession } from '../../../lib/session';
import { isTourId, TOURS, type TourId, type TourScreenKey } from '../../../lib/tours';
import { Button, Header, Screen, Skeleton, SkeletonGroup, Text } from '../../../ui';
import { useJobList, useMyJobs } from '../../trabajos';
import { useTourStore, type ResolvedStep } from '../../../lib/tour-store';

interface TourJobs {
  /** Trabajo de los pasos sobre el detalle (S3). */
  detail?: string;
  /** Trabajo en el que ya está, para «Mi trabajo» (S4) y «Subir mi video» (S4a). */
  joined?: string;
}

/** Dirección real de cada paso. Sin el trabajo que necesita, el paso se enseña donde se esté. */
function hrefFor(screen: TourScreenKey, jobs: TourJobs): string | null {
  switch (screen) {
    case 'jobs':
      return '/trabajos';
    case 'money':
      return '/mi-dinero';
    case 'jobDetail':
      return jobs.detail ? `/trabajo/${jobs.detail}` : null;
    case 'myWork':
      return jobs.joined ? `/trabajo/${jobs.joined}/mi-trabajo` : null;
    case 'submit':
      return jobs.joined ? `/subir/${jobs.joined}` : null;
  }
}

/** El primero en el que está y todavía puede subir videos; si no, el primero. */
function pickJoined(items: readonly MyJob[] | undefined) {
  return (items?.find((job) => job.status === 'active') ?? items?.[0])?.id;
}

/** Para «Mira cuánto ganarías»: un trabajo abierto y público; si no hay, el primero que se vea. */
function pickDetail(items: readonly JobListItem[] | undefined) {
  const visible = items?.filter((job): job is JobSummary => !job.locked);
  return (
    visible?.find((job) => job.status === 'active' && job.visibility === 'public') ?? visible?.[0]
  )?.id;
}

/**
 * `/recorrido/[id]`: prepara un recorrido y lo empieza sobre la pantalla real del primer paso.
 * No se queda en el historial: se reemplaza por esa pantalla. Parámetros:
 * - `trabajo`: el trabajo de «Cómo se hace este trabajo» (desde S3 o S4).
 * - `paso`: empezar en otro paso (lo usan las capturas de la vista previa).
 * - `aqui`: quien lo abre ya es la pantalla del primer paso (S3); se vuelve a ella.
 */
export function TourScreen() {
  const { t } = useTranslation('recorridos');
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    trabajo?: string;
    paso?: string;
    aqui?: string;
  }>();
  const tourId: TourId | null = isTourId(params.id) ? params.id : null;
  const signedIn = useSession((s) => s.status === 'signedIn');

  const screens = new Set(tourId ? TOURS[tourId].steps.map((step) => step.screen) : []);
  const needsJoined = signedIn && (screens.has('myWork') || screens.has('submit'));
  const needsList = screens.has('jobDetail') && !params.trabajo;
  const mine = useMyJobs({ enabled: needsJoined });
  const list = useJobList(undefined, { enabled: needsList });
  // Si una lista falla, el recorrido sigue igual: esos pasos salen sin señalar nada.
  const ready = (!needsJoined || !mine.isPending) && (!needsList || !list.isPending);

  const started = useRef(false);
  useEffect(() => {
    if (!tourId || !ready || started.current) return;
    started.current = true;
    const jobs: TourJobs = {
      detail: params.trabajo ?? pickDetail(list.data?.pages[0]?.items),
      joined: pickJoined(mine.data?.items),
    };
    const steps: ResolvedStep[] = TOURS[tourId].steps.map((step) => ({
      ...step,
      href: hrefFor(step.screen, jobs),
    }));
    const wanted = Number(params.paso);
    const index = Number.isInteger(wanted)
      ? Math.min(Math.max(wanted - 1, 0), steps.length - 1)
      : 0;
    useTourStore.getState().start({ id: tourId, steps, index });
    const href = steps[index]?.href;
    // Abierto desde la pantalla del primer paso: se vuelve a ella (sin otra copia encima).
    if (href && params.aqui === '1' && router.canGoBack()) router.back();
    else if (href) router.replace(href);
  }, [tourId, ready, params.trabajo, params.paso, params.aqui, list.data, mine.data, router]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ayuda'));

  // Si el primer paso no tenía pantalla, el recorrido se hizo aquí: al terminarlo, se vuelve.
  const active = useTourStore((s) => s.tour !== null);
  useEffect(() => {
    // Se mira el estado de ahora: en el primer render `active` todavía no ve el recorrido recién empezado.
    if (!started.current || active || useTourStore.getState().tour) return;
    if (router.canGoBack()) router.back();
    else router.replace('/ayuda');
  }, [active, router]);

  if (!tourId) {
    return (
      <Screen>
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="title1" accessibilityRole="header">
            {t('notFound.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('notFound.body')}
          </Text>
        </View>
        <Button variant="soft" label={t('notFound.back')} onPress={goBack} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header onBack={goBack} />
      <SkeletonGroup label={t('loading')} className="gap-4">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton />
        <Skeleton className="h-48 rounded-card-large" />
      </SkeletonGroup>
    </Screen>
  );
}
