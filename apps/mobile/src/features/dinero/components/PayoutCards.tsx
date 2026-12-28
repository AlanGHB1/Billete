import { formatMoney, type Payout } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Check, cx, MoneyText, PastelGradient, Text } from '../../../ui';
import {
  etaKey,
  failureCode,
  formatTime,
  formatWeekdayDay,
  METHOD_FIX_KEY,
  relativeDay,
  formatDayMonth,
} from '../format';
import { Alert } from './icons';

type StepState = 'done' | 'current' | 'next';

function Step({
  state,
  title,
  detail,
  last,
}: {
  state: StepState;
  title: string;
  detail: string | null;
  last: boolean;
}) {
  const { t } = useTranslation('dinero');
  const stateText =
    state === 'done'
      ? t('payout.stepDone')
      : state === 'current'
        ? t('payout.stepNow')
        : t('payout.stepNext');
  return (
    <View
      accessible
      accessibilityLabel={[stateText, title, detail].filter(Boolean).join('. ')}
      className={cx('flex-row gap-3', !last && 'pb-4')}
    >
      <View
        className={cx(
          'h-8 w-8 items-center justify-center rounded-full border-2',
          state === 'done' && 'border-action bg-action',
          state === 'current' && 'border-selected bg-selected',
          state === 'next' && 'border-separator',
        )}
      >
        {state === 'done' ? <Check size={16} color="onAction" /> : null}
        {state === 'current' ? <View className="h-3 w-3 rounded-full bg-action" /> : null}
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline" tone={state === 'next' ? 'secondary' : 'default'}>
          {title}
        </Text>
        {detail ? (
          <Text variant="subhead" tone="secondary">
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function useDayAndTime(iso: string, now: Date) {
  const { t } = useTranslation('dinero');
  const day = relativeDay(iso, now);
  const dayText =
    day === 'today'
      ? t('dates.todayCap')
      : day === 'yesterday'
        ? t('dates.yesterdayCap')
        : formatDayMonth(iso);
  return t('dates.at', { day: dayText, time: formatTime(iso) });
}

/**
 * S5·→ «Tu retiro va en camino»: enviado → el proveedor lo procesa → llega, con la fecha límite
 * que da la API (`expectedBy`) y «Escríbenos» si no llega. También muestra «Tu dinero llegó».
 */
export function PayoutTracker({
  payout,
  now,
  onWrite,
}: {
  payout: Payout;
  now: Date;
  onWrite: () => void;
}) {
  const { t } = useTranslation('dinero');
  const method = t(`methods.${payout.method}`);
  const eta = etaKey(payout.etaTextKey);
  const completed = payout.status === 'completed';
  const sentAt = useDayAndTime(payout.createdAt, now);
  const arrivedAt = useDayAndTime(payout.completedAt ?? payout.createdAt, now);

  return (
    <View className="gap-3">
      <View className="gap-4 overflow-hidden rounded-card bg-card-base p-4">
        <PastelGradient />
        <View className="gap-1 border-b border-separator pb-3">
          <View className="flex-row flex-wrap items-center justify-between gap-2">
            <Text variant="headline" accessibilityRole="header" className="flex-1">
              {completed ? t('payout.completedTitle') : t('payout.inFlightTitle')}
            </Text>
            <MoneyText cents={payout.amountCents} variant="headline" />
          </View>
          <Text variant="subhead" tone="secondary">
            {t('payout.to', { method, destination: payout.destinationMasked })}
          </Text>
        </View>
        <View>
          <Step state="done" title={t('payout.stepSent')} detail={sentAt} last={false} />
          <Step
            state={completed ? 'done' : 'current'}
            title={t('payout.stepProcessing', { method })}
            detail={eta ? t(`eta.${eta}.mayTake`) : null}
            last={false}
          />
          <Step
            state={completed ? 'done' : 'next'}
            title={
              completed ? t('payout.stepArrived', { method }) : t('payout.stepArrives', { method })
            }
            detail={
              completed
                ? arrivedAt
                : t('payout.noLaterThan', { date: formatWeekdayDay(payout.expectedBy) })
            }
            last
          />
        </View>
      </View>
      {completed ? null : (
        <View className="flex-row flex-wrap items-center gap-x-1 px-1">
          <Text variant="subhead" tone="secondary">
            {t('payout.notify')} {t('payout.late', { date: formatWeekdayDay(payout.expectedBy) })}
          </Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('payout.write')}
            onPress={onWrite}
            className="min-h-11 justify-center active:opacity-60"
          >
            <Text variant="subhead" tone="link" className="font-semibold">
              {t('payout.write')}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/**
 * S5·! «Tu retiro no llegó»: qué pasó (según `failureCode`), que no perdió nada (el monto vuelve
 * a la Billetera, lo dice la API con `reversed`) y el botón para corregir la cuenta.
 */
export function PayoutFailedCard({ payout, onFix }: { payout: Payout; onFix: () => void }) {
  const { t } = useTranslation('dinero');
  const method = t(`methods.${payout.method}`);
  return (
    <View
      className="gap-3 overflow-hidden rounded-card border-2 border-danger bg-card-base p-4"
      accessibilityRole="alert"
    >
      <PastelGradient />
      <View className="flex-row items-center gap-3">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-danger">
          <Alert size={18} color="onDanger" />
        </View>
        <Text variant="headline" className="flex-1">
          {t('payout.failedTitle')}
        </Text>
      </View>
      <Text variant="body">
        {t(`payout.failed.${failureCode(payout.failureCode)}`, {
          method,
          destination: payout.destinationMasked,
        })}
      </Text>
      {payout.status === 'reversed' ? (
        <Text variant="subhead" tone="secondary">
          {t('payout.returnedBefore')}
          {/* Verde = dinero (CLAUDE.md §5), como en el mapa. */}
          <Text variant="subhead" tone="money" className="font-semibold">
            {formatMoney(payout.amountCents)}
          </Text>
          {t('payout.returnedAfter')}
        </Text>
      ) : null}
      <Button label={t(METHOD_FIX_KEY[payout.method])} onPress={onFix} />
    </View>
  );
}
