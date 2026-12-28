import { CAMPAIGN_CATEGORIES, type CampaignCategory, type JobSummary } from '@billete/shared';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DevNavigator, SHOW_DEV_NAVIGATOR } from '../../../dev/DevNavigator';
import { useRouter } from 'expo-router';
import { Button, Chip, Grid, LoadFailureScreen, Skeleton, SkeletonGroup, Text } from '../../../ui';
import { useJobList } from '../queries';
import { JobCard, LockedJobCard, type JobCardAction } from './JobCard';
import { EmptyState, ErrorRetry } from './StateViews';

const FILTERS: (CampaignCategory | undefined)[] = [undefined, ...CAMPAIGN_CATEGORIES];

function CardSkeleton() {
  return (
    <View className="gap-3 rounded-card-large bg-card-base p-4">
      <Skeleton className="h-[72px] w-[72px] rounded-tile" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="w-1/2" />
      <Skeleton className="h-14 rounded-full" />
    </View>
  );
}

export interface JobsListProps {
  /** Lo de arriba: título, subtítulo y avatar (S2) o «Atrás» (S0a). */
  header: ReactNode;
  /** Botón de cada tarjeta según el trabajo y quién mira. */
  actionFor: (job: JobSummary) => JobCardAction;
  /** Tocar una privada con candado (solo sin sesión). */
  onLockedPress: (id: string) => void;
}

/**
 * Lista de trabajos de S2 y S0a: filtros de categoría, tarjetas grandes y más páginas al llegar
 * al final (cursor). Con sus estados: cargando, error con reintento y vacío.
 */
export function JobsList({ header, actionFor, onLockedPress }: JobsListProps) {
  const { t } = useTranslation('trabajos');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [category, setCategory] = useState<CampaignCategory | undefined>(undefined);
  const list = useJobList(category);
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];

  const loadMore = () => {
    if (list.hasNextPage && !list.isFetchingNextPage && !list.isFetchNextPageError) {
      void list.fetchNextPage();
    }
  };

  const filters = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-4"
      contentContainerClassName="gap-2 px-4"
      accessibilityRole="radiogroup"
      accessibilityLabel={t('list.filters')}
    >
      {FILTERS.map((value) => (
        <Chip
          key={value ?? 'all'}
          accessibilityRole="radio"
          label={value ? t(`categories.${value}`) : t('categories.all')}
          selected={category === value}
          onPress={() => setCategory(value)}
        />
      ))}
    </ScrollView>
  );

  const empty = list.isPending ? (
    <SkeletonGroup label={t('state.loadingJobs')} className="gap-4">
      <CardSkeleton />
      <CardSkeleton />
    </SkeletonGroup>
  ) : list.isError ? (
    <ErrorRetry
      error={list.error}
      retrying={list.isRefetching}
      onRetry={() => void list.refetch()}
    />
  ) : (
    <EmptyState
      icon={<Grid color="link" />}
      title={t('list.emptyTitle')}
      body={t('list.emptyBody')}
      action={
        category ? (
          <Button
            variant="link"
            label={t('list.emptyAll')}
            onPress={() => setCategory(undefined)}
          />
        ) : undefined
      }
    />
  );

  // Sin ningún trabajo cargado (ni guardado) no hay nada que enseñar: X1 o X2 a pantalla completa.
  // Con un filtro elegido, el aviso pequeño deja volver a «Todos».
  if (list.isError && list.data === undefined && category === undefined) {
    return (
      <LoadFailureScreen
        error={list.error}
        retrying={list.isRefetching}
        onRetry={() => void list.refetch()}
        onWriteUs={() => router.push('/ayuda/escribenos')}
      />
    );
  }

  const footer = list.isFetchNextPageError ? (
    <ErrorRetry error={list.error} onRetry={() => void list.fetchNextPage()} />
  ) : list.isFetchingNextPage ? (
    <SkeletonGroup label={t('list.loadingMore')}>
      <CardSkeleton />
    </SkeletonGroup>
  ) : list.hasNextPage ? (
    <Button variant="soft" label={t('list.more')} onPress={loadMore} />
  ) : undefined;

  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      <FlatList
        testID="jobs-list"
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) =>
          item.locked ? (
            <LockedJobCard onPress={() => onLockedPress(item.id)} />
          ) : (
            <JobCard job={item} action={actionFor(item)} />
          )
        }
        ListHeaderComponent={
          <View className="gap-4">
            {header}
            {filters}
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        contentContainerClassName="gap-4 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      />
      {/* SOLO DESARROLLO: esta lista no usa `Screen`, así que la flecha va aquí. */}
      {SHOW_DEV_NAVIGATOR ? <DevNavigator /> : null}
    </View>
  );
}

/** Título y subtítulo de la lista («Trabajos · Elige uno y gana dinero con tus videos»). */
export function JobsListTitle({ subtitle, trailing }: { subtitle: string; trailing?: ReactNode }) {
  const { t } = useTranslation('trabajos');
  return (
    <View className="flex-row items-start justify-between gap-3">
      <View className="min-w-0 flex-1 gap-1">
        <Text variant="largeTitle" accessibilityRole="header">
          {t('list.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {subtitle}
        </Text>
      </View>
      {trailing}
    </View>
  );
}
