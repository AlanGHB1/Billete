import { formatMoney, type MyWork } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { TOUR_TARGETS, tourHref } from '../../../lib/tours';
import {
  Bubble,
  Button,
  Check,
  ChevronRight,
  CoachMarkTarget,
  FormCard,
  Header,
  MoneyText,
  Screen,
  Section,
  Text,
} from '../../../ui';
import { AdminAvatar } from '../components/AdminAvatar';
import { Play } from '../components/icons';
import { ErrorState, LoadingState } from '../components/StateViews';
import { StepsCard } from '../components/StepsCard';
import { Tile } from '../components/Tiles';
import { VideoRow } from '../components/VideoRow';
import { formatDayMonth, formatDuration, isRejectedStatus } from '../format';
import { flattenPages, useMySubmissions, useMyWork } from '../queries';
import { publicarRoutes } from '../routes';

/**
 * S4 · Mi trabajo (y S4·fin, trabajo terminado). Lo ganado y «Subir mi video»; «Cómo hacer tu
 * video» (video y pasos); «¿Dudas? Escríbele al admin»; y «Tus videos» con su estado, paginado.
 * Todo sale de la API: la app no calcula dinero ni estados (CLAUDE.md §0.3).
 */
export function MyWorkScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaignId = String(id ?? '');
  const work = useMyWork(campaignId);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(publicarRoutes.home));

  return (
    <Screen refreshable>
      <Header onBack={goBack} />
      {work.data === undefined && !work.isError ? (
        <LoadingState />
      ) : work.data === undefined ? (
        <ErrorState error={work.error} onRetry={() => void work.refetch()} />
      ) : (
        <MyWorkContent work={work.data} />
      )}
    </Screen>
  );
}

function MyWorkContent({ work }: { work: MyWork }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const campaignId = work.job.id;
  const ended = work.job.status === 'ended';

  const upload = () =>
    work.socialConnected
      ? router.push(publicarRoutes.submit(campaignId))
      : router.push({ pathname: publicarRoutes.connect, params: { campaignId } });

  const watchLabel =
    work.explainerVideo?.durationSeconds != null
      ? t('myWork.watchDuration', {
          duration: formatDuration(t, work.explainerVideo.durationSeconds),
        })
      : t('myWork.watch');

  return (
    <>
      <View className="flex-row items-center gap-4">
        <Tile label={work.job.title} />
        <View className="min-w-0 flex-1 gap-1">
          {ended ? (
            <Text variant="subhead" tone="secondary" className="font-semibold">
              {t('myWork.endedOn', { date: formatDayMonth(work.job.endsAt) })}
            </Text>
          ) : (
            <View className="flex-row items-center gap-1">
              <Text variant="subhead" tone="link" className="font-semibold">
                {t('myWork.joined')}
              </Text>
              <Check size={16} color="link" />
            </View>
          )}
          <Text variant="title1" accessibilityRole="header">
            {work.job.title}
          </Text>
        </View>
      </View>

      <FormCard>
        <View className="gap-1">
          <Text variant="subhead" tone="secondary">
            {t('myWork.earnedLabel')}
          </Text>
          <MoneyText cents={work.earnings.earnedCents} tone="money" />
          <Text variant="subhead" tone="secondary">
            {t('myWork.videos', { count: work.earnings.acceptedVideos })}
          </Text>
          {work.earnings.pendingCents > 0 ? (
            <Text variant="subhead" tone="pending">
              {t('myWork.pending', { amount: formatMoney(work.earnings.pendingCents) })}
            </Text>
          ) : null}
        </View>
        {work.canSubmit ? (
          <View className="gap-1">
            <CoachMarkTarget id={TOUR_TARGETS.workUpload}>
              <Button label={t('myWork.upload')} onPress={upload} />
            </CoachMarkTarget>
            <Button
              variant="link"
              label={t('myWork.tourLink')}
              onPress={() => router.push(tourHref('como-se-hace', { trabajo: campaignId }))}
            />
          </View>
        ) : (
          <>
            <Button label={t('myWork.uploadClosed')} disabled />
            <Text variant="subhead" tone="secondary">
              {work.countingUntil ? (
                <>
                  {t('myWork.countingUntilBefore')}
                  <Text variant="subhead" className="font-semibold">
                    {formatDayMonth(work.countingUntil)}
                  </Text>
                  {t('myWork.countingUntilAfter')}
                </>
              ) : (
                t('myWork.endedNoCounting')
              )}
            </Text>
          </>
        )}
      </FormCard>

      <Section title={t('myWork.howTo')}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={watchLabel}
          onPress={() => router.push(publicarRoutes.explainer(campaignId))}
          className="min-h-20 flex-row items-center gap-4 rounded-card bg-action px-5 py-4 active:bg-action-pressed"
        >
          <View className="h-12 w-12 items-center justify-center rounded-full bg-surface">
            <Play size={22} color="text" fill="text" />
          </View>
          <Text variant="headline" tone="onAction" className="flex-1">
            {watchLabel}
          </Text>
        </Pressable>
        <StepsCard steps={work.steps} />
      </Section>

      {work.admin ? <AdminCard campaignId={campaignId} name={work.admin.name} /> : null}

      <Section title={t('myWork.videosTitle')}>
        <MyVideos campaignId={campaignId} />
      </Section>
    </>
  );
}

function AdminCard({ campaignId, name }: { campaignId: string; name: string }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const title = t('myWork.adminTitle');
  const body = t('myWork.adminBody', { name });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      onPress={() => router.push(publicarRoutes.chat(campaignId))}
      className="min-h-20 flex-row items-center gap-3 rounded-card bg-surface p-4 active:bg-fill"
    >
      <AdminAvatar name={name} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {body}
        </Text>
      </View>
      <ChevronRight />
    </Pressable>
  );
}

function MyVideos({ campaignId }: { campaignId: string }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const videos = useMySubmissions(campaignId);

  if (videos.data === undefined && !videos.isError) return <LoadingState />;
  if (videos.data === undefined) {
    return (
      <ErrorState
        error={videos.error}
        message={t('myWork.videosError')}
        onRetry={() => void videos.refetch()}
      />
    );
  }

  const items = flattenPages(videos.data);
  if (items.length === 0) {
    return (
      <Bubble padded>
        <Text variant="body" tone="secondary">
          {t('myWork.videosEmpty')}
        </Text>
      </Bubble>
    );
  }

  const firstRejected = items.find((item) => item.rejectionReason !== null);
  // Recorridos «Cuándo me pagan» y «Video no aceptado»: el primer video de cada estado.
  const firstOf = (match: (video: (typeof items)[number]) => boolean) => items.find(match)?.id;
  const marks = new Map<string | undefined, string>([
    [firstOf((video) => video.status === 'counting'), TOUR_TARGETS.workCountingVideo],
    [firstOf((video) => video.status === 'paid'), TOUR_TARGETS.workPaidVideo],
    [firstOf((video) => isRejectedStatus(video.status)), TOUR_TARGETS.workRejectedVideo],
  ]);
  return (
    <View className="gap-3">
      <Bubble>
        {items.map((video, index) => {
          const row = (
            <VideoRow
              key={video.id}
              video={video}
              separator={index < items.length - 1}
              onPress={
                isRejectedStatus(video.status)
                  ? () => router.push(publicarRoutes.video(video.id))
                  : undefined
              }
            />
          );
          const mark = marks.get(video.id);
          return mark ? (
            <CoachMarkTarget key={video.id} id={mark}>
              {row}
            </CoachMarkTarget>
          ) : (
            row
          );
        })}
      </Bubble>
      {firstRejected?.rejectionReason ? (
        <CoachMarkTarget id={TOUR_TARGETS.workRejectedReason}>
          <Text variant="footnote" tone="secondary">
            {t('myWork.rejectedHint', {
              reason: t(`reason.${firstRejected.rejectionReason}.short`),
            })}
          </Text>
        </CoachMarkTarget>
      ) : null}
      {videos.hasNextPage ? (
        <Button
          variant="link"
          label={t('myWork.videosMore')}
          loading={videos.isFetchingNextPage}
          onPress={() => void videos.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}
