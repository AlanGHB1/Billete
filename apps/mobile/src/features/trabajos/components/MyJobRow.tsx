import { formatMoney, type MyJob } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { ChevronRight, cx, MoneyText, Text } from '../../../ui';
import { JobTile } from './JobTile';

/**
 * Fila de «Tus trabajos» (S1): «Streamer de Warzone · 3 videos · ganaste $18.60». Lo ganado va en
 * verde porque es dinero; lo calcula la API desde el ledger.
 */
export function MyJobRow({
  job,
  separator,
  onPress,
}: {
  job: MyJob;
  separator: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation('trabajos');
  const first =
    job.status === 'ended'
      ? t('home.myJobs.ended')
      : job.videos.accepted > 0
        ? t('home.myJobs.videos', { count: job.videos.accepted })
        : t('home.myJobs.noVideos');
  const earned = job.earnedCents > 0;
  const a11y = earned
    ? `${job.title}. ${first} · ${t('home.myJobs.earned')}${formatMoney(job.earnedCents)}`
    : `${job.title}. ${first}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      className={cx(
        'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill',
        separator && 'border-b border-separator',
      )}
    >
      <JobTile category={job.category} imageUrl={job.imageUrl} size="medium" />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{job.title}</Text>
        <Text variant="subhead" tone="secondary">
          {first}
          {earned ? (
            <>
              {` · ${t('home.myJobs.earned')}`}
              <MoneyText
                cents={job.earnedCents}
                tone="money"
                variant="subhead"
                className="font-bold"
              />
            </>
          ) : null}
        </Text>
      </View>
      <ChevronRight />
    </Pressable>
  );
}
