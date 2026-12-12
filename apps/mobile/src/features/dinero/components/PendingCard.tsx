import { formatMoney, type PendingEarning } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { cx, PastelGradient, Text } from '../../../ui';
import { formatWeekdayDay } from '../format';
import { Clock } from './icons';

/**
 * «$10.20 en camino · De videos que todavía cuentan vistas» (S5) y, debajo, cada video con la
 * fecha en que termina de contar. Montos tal cual los da la API (`pendingCents`, por video).
 */
export function PendingCard({
  totalCents,
  items,
}: {
  totalCents: number;
  items: readonly PendingEarning[];
}) {
  const { t } = useTranslation('dinero');
  return (
    <View className="overflow-hidden rounded-card bg-card-base">
      <PastelGradient />
      <View accessible className="flex-row items-center gap-4 p-4">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-pending-soft">
          <Clock color="pending" />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text variant="title3" tone="pending">
            {t('pending.title', { amount: formatMoney(totalCents) })}
          </Text>
          <Text variant="subhead" tone="secondary">
            {t('pending.subtitle')}
          </Text>
        </View>
      </View>
      {items.map((item, index) => {
        const detail = item.earningsFrozen
          ? t('pending.reviewing')
          : item.countingEndsAt
            ? t('pending.countingUntil', { date: formatWeekdayDay(item.countingEndsAt) })
            : t('pending.afterWindow');
        const name = item.videoTitle ?? item.campaignTitle;
        return (
          <View
            key={item.submissionId}
            accessible
            accessibilityLabel={`${name}. ${item.campaignTitle}. ${detail}. ${formatMoney(item.amountCents)}`}
            className={cx(
              'min-h-14 flex-row items-center gap-3 border-t border-separator px-4 py-3',
              index === items.length - 1 && 'pb-4',
            )}
          >
            <View className="min-w-0 flex-1 gap-0.5">
              <Text variant="callout" className="font-semibold">
                {name}
              </Text>
              <Text variant="footnote" tone="secondary">
                {t('movements.detail', { what: item.campaignTitle, date: detail })}
              </Text>
            </View>
            <Text variant="callout" tone="pending" className="font-semibold">
              {formatMoney(item.amountCents)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
