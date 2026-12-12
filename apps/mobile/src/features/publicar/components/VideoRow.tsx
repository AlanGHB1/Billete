import { formatCount, formatMoney, type SubmissionSummary } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { ChevronRight, cx, MoneyText, StatusPill, Text } from '../../../ui';
import { formatDayMonth, isRejectedStatus, STATUS_TONE } from '../format';
import { VideoThumb } from './Tiles';

/** Título del video, o «Video del 12 de diciembre» si la red no lo dio. */
export function useVideoTitle() {
  const { t } = useTranslation('publicar');
  return (video: Pick<SubmissionSummary, 'title' | 'createdAt'>) =>
    video.title ?? t('state.untitledVideo', { date: formatDayMonth(video.createdAt) });
}

/**
 * Una fila de «Tus videos» (S4 y S4e): miniatura, título, estado y lo ganado. Los «No se aceptó»
 * se pueden tocar y abren S4·✕. El estado lo decide la API; aquí solo se pinta.
 */
export function VideoRow({
  video,
  onPress,
  separator = false,
}: {
  video: SubmissionSummary;
  onPress?: () => void;
  separator?: boolean;
}) {
  const { t } = useTranslation('publicar');
  const videoTitle = useVideoTitle();
  const base = videoTitle(video);
  const title =
    video.status === 'counting' && video.views !== null
      ? t('myWork.titleWithViews', { title: base, views: formatCount(video.views) })
      : base;
  const status = t(`status.${video.status}`);
  const rejected = isRejectedStatus(video.status);
  const showEarned = video.earnedCents > 0;

  const label = onPress
    ? t('myWork.videoOpenA11y', { title, status })
    : showEarned
      ? t('myWork.videoMoneyA11y', {
          title,
          status,
          amount: formatMoney(video.earnedCents, { sign: 'always' }),
        })
      : t('myWork.videoA11y', { title, status });

  const content = (
    <>
      <VideoThumb />
      <View className="min-w-0 flex-1 gap-2">
        <Text variant="headline">{title}</Text>
        <StatusPill label={status} tone={STATUS_TONE[video.status]} />
      </View>
      {showEarned ? (
        <MoneyText cents={video.earnedCents} sign="always" tone="money" variant="title3" />
      ) : rejected ? (
        // «$0» en gris: no es dinero ganado, así que no va en verde.
        <Text variant="title3" tone="secondary">
          {formatMoney(0)}
        </Text>
      ) : null}
      {onPress ? <ChevronRight /> : null}
    </>
  );
  const rowClass = cx(
    'min-h-14 flex-row items-center gap-3 px-4 py-3',
    separator && 'border-b border-separator',
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className={cx(rowClass, 'active:bg-fill')}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View accessible accessibilityLabel={label} className={rowClass}>
      {content}
    </View>
  );
}
