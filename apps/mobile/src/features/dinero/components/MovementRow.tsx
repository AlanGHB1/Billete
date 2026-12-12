import { formatMoney, type Movement } from '@billete/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { cx, MoneyText, Text } from '../../../ui';
import { failureCode, formatDayMonth, relativeDay } from '../format';
import { Alert, ArrowUpRight, Minus, Plus } from './icons';

/** Una fila de «Movimientos» (S5): icono, qué fue, cuándo y el monto con signo de la API. */
export function MovementRow({
  movement,
  now,
  separator,
}: {
  movement: Movement;
  now: Date;
  separator: boolean;
}) {
  const { t } = useTranslation('dinero');
  const day = relativeDay(movement.createdAt, now);
  const date =
    day === 'today'
      ? t('dates.today')
      : day === 'yesterday'
        ? t('dates.yesterday')
        : formatDayMonth(movement.createdAt);
  const dateCap =
    day === 'today'
      ? t('dates.todayCap')
      : day === 'yesterday'
        ? t('dates.yesterdayCap')
        : formatDayMonth(movement.createdAt);
  const method = movement.payout ? t(`methods.${movement.payout.method}`) : '';
  const payoutStatus = movement.payout?.status;

  let title: string;
  let subtitle: string;
  let icon: ReactNode;
  let tile: string;
  switch (movement.kind) {
    case 'earning':
      title = t('movements.earning');
      subtitle = movement.campaignTitle
        ? t('movements.detail', { what: movement.campaignTitle, date })
        : dateCap;
      icon = <Plus color="money" />;
      tile = 'bg-money-soft';
      break;
    case 'payout':
      if (payoutStatus === 'requested' || payoutStatus === 'processing') {
        title = t('movements.payoutInFlight', { method });
        subtitle = t('movements.onTheWayDetail', { date: dateCap });
      } else if (payoutStatus === 'failed' || payoutStatus === 'reversed') {
        title = t('movements.payoutReturned', { method });
        subtitle = dateCap;
      } else {
        title = t('movements.payoutDone', { method });
        subtitle = dateCap;
      }
      icon = <ArrowUpRight color="link" />;
      tile = 'bg-selected';
      break;
    case 'payout_fee':
      title = t('movements.fee', { method });
      subtitle = dateCap;
      icon = <Minus color="text2" />;
      tile = 'bg-fill';
      break;
    case 'payout_reversal':
      title = t('movements.reversal');
      subtitle = t('movements.detail', {
        what: dateCap,
        date: t(`payout.reversalReason.${failureCode(movement.payout?.failureCode)}`, { method }),
      });
      icon = <Alert color="danger" />;
      tile = 'bg-danger-soft';
      break;
    case 'adjustment':
      title = t('movements.adjustment');
      subtitle = dateCap;
      icon = <Minus color="text2" />;
      tile = 'bg-fill';
      break;
  }

  const positive = movement.amountCents > 0;
  return (
    <View
      accessible
      accessibilityLabel={t('movements.a11y', {
        title,
        subtitle,
        amount: formatMoney(movement.amountCents, { sign: 'always' }),
      })}
      className={cx(
        'min-h-16 flex-row items-center gap-3 px-4 py-3',
        separator && 'border-b border-separator',
      )}
    >
      <View className={cx('h-11 w-11 items-center justify-center rounded-full', tile)}>{icon}</View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {subtitle}
        </Text>
      </View>
      <MoneyText
        cents={movement.amountCents}
        sign="always"
        tone={positive ? 'money' : 'default'}
        variant="headline"
      />
    </View>
  );
}
