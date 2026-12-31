import { formatMoney, type Balance } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useScreenNow } from '../../../hooks/useScreenNow';
import { TOUR_TARGETS } from '../../../lib/tours';
import {
  CoachMarkTarget,
  Bubble,
  Button,
  LoadFailureScreen,
  ProfileButton,
  Screen,
  Section,
  StatusPill,
  Text,
  WalletCard,
} from '../../../ui';
import { ErrorBlock, LoadingBlock } from '../components/LoadStates';
import { EmptyMovements, HowMoneyArrives, MissingCard } from '../components/MoneyBlocks';
import { MovementRow } from '../components/MovementRow';
import { PayoutFailedCard, PayoutTracker } from '../components/PayoutCards';
import { PendingCard } from '../components/PendingCard';
import { etaKey } from '../format';
import {
  useBalance,
  useMovements,
  usePayout,
  usePayoutAccounts,
  usePayoutMethods,
  usePendingEarnings,
} from '../queries';
import { JOBS_HREF, WITHDRAW_HREFS, WRITE_US_HREF } from '../routes';

/** Primera vez en $0 (S5·0): nada disponible, nada en camino y nunca retiró. */
function isFirstTime(balance: Balance) {
  return (
    balance.availableCents === 0 &&
    balance.pendingCents === 0 &&
    balance.thisWeekCents === 0 &&
    balance.latestPayoutId === null
  );
}

function WalletChips({ balance }: { balance: Balance }) {
  const { t } = useTranslation('dinero');
  if (isFirstTime(balance)) {
    return <StatusPill tone="neutral" label={t('wallet.firstMoney')} />;
  }
  return (
    <>
      {balance.thisWeekCents > 0 ? (
        <StatusPill
          tone="money"
          label={t('wallet.thisWeek', {
            amount: formatMoney(balance.thisWeekCents, { sign: 'always' }),
          })}
        />
      ) : null}
      {balance.pendingCents > 0 ? (
        <CoachMarkTarget id={TOUR_TARGETS.moneyPending}>
          <StatusPill
            tone="pending"
            label={t('wallet.onTheWay', { amount: formatMoney(balance.pendingCents) })}
          />
        </CoachMarkTarget>
      ) : null}
    </>
  );
}

/** El texto de debajo de «Retirar mi dinero»: cuánto puede retirar o desde cuánto podrá. */
function WithdrawHint({ balance }: { balance: Balance }) {
  const { t } = useTranslation('dinero');
  const accounts = usePayoutAccounts();
  const methods = usePayoutMethods();

  let text: string | null = null;
  if (balance.canWithdraw) {
    const primary = accounts.data?.items.find((item) => item.isPrimary);
    const option = methods.data?.items.find((item) => item.method === primary?.method);
    const eta = etaKey(option?.etaTextKey);
    text =
      primary && eta
        ? t('withdraw.canWithdrawTo', {
            amount: formatMoney(balance.availableCents),
            method: t(`methods.${primary.method}`),
            eta: t(`eta.${eta}.inline`),
          })
        : t('withdraw.canWithdraw', { amount: formatMoney(balance.availableCents) });
  } else if (balance.minPayoutCents === null) {
    text = t('withdraw.noMethods');
  } else if (balance.missingCents > 0 && balance.availableCents === 0) {
    text = t('withdraw.fromMinimum', { amount: formatMoney(balance.minPayoutCents) });
  }
  if (!text) return null;
  return (
    <Text variant="subhead" tone="secondary" className="text-center">
      {text}
    </Text>
  );
}

function NoticeCard({ balance, now }: { balance: Balance; now: Date }) {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const payout = usePayout(balance.notice ? balance.latestPayoutId : null);
  if (!balance.notice || !balance.latestPayoutId) return null;
  if (payout.isPending) return <LoadingBlock label={t('loading')} />;
  if (payout.isError) {
    return (
      <ErrorBlock
        title={t('loadError')}
        error={payout.error}
        onRetry={() => void payout.refetch()}
      />
    );
  }
  if (balance.notice === 'payout_failed') {
    return (
      <PayoutFailedCard
        payout={payout.data}
        onFix={() => router.push({ pathname: WITHDRAW_HREFS.account, params: { corregir: '1' } })}
      />
    );
  }
  return (
    <PayoutTracker payout={payout.data} now={now} onWrite={() => router.push(WRITE_US_HREF)} />
  );
}

function Movements({ now }: { now: Date }) {
  const { t } = useTranslation('dinero');
  const movements = useMovements();
  if (movements.isPending) return <LoadingBlock label={t('loading')} />;
  if (movements.isError) {
    return (
      <ErrorBlock
        title={t('loadError')}
        error={movements.error}
        onRetry={() => void movements.refetch()}
      />
    );
  }
  const items = movements.data.pages.flatMap((page) => page.items);
  if (items.length === 0) return <EmptyMovements />;
  return (
    <View className="gap-3">
      <Bubble>
        {items.map((movement, index) => (
          <MovementRow
            key={movement.id}
            movement={movement}
            now={now}
            separator={index < items.length - 1}
          />
        ))}
      </Bubble>
      {movements.isFetchNextPageError ? (
        <Text variant="subhead" tone="danger" accessibilityRole="alert" className="text-center">
          {t('movements.loadMoreError')}
        </Text>
      ) : null}
      {movements.hasNextPage ? (
        <Button
          variant="soft"
          label={t('movements.more')}
          loading={movements.isFetchingNextPage}
          onPress={() => void movements.fetchNextPage()}
        />
      ) : null}
    </View>
  );
}

function Pending() {
  const { t } = useTranslation('dinero');
  const pending = usePendingEarnings();
  if (pending.isPending) return null;
  if (pending.isError) {
    return (
      <ErrorBlock
        title={t('loadError')}
        error={pending.error}
        onRetry={() => void pending.refetch()}
      />
    );
  }
  if (pending.data.totalCents <= 0 && pending.data.items.length === 0) return null;
  return <PendingCard totalCents={pending.data.totalCents} items={pending.data.items} />;
}

/**
 * S5 · Mi dinero, con sus estados (CLAUDE.md §6): S5·0 primera vez, S5·<5 menos del mínimo,
 * S5·→ retiro en camino y S5·! retiro que falló. Todos los montos y el aviso de arriba
 * los decide la API (`GET /v1/me/balance`); esta pantalla solo los muestra.
 */
export function MoneyScreen() {
  const { t } = useTranslation('dinero');
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const balance = useBalance();
  // Referencia para «hoy» y «ayer»: al volver a la pantalla o al llegar datos nuevos.
  const now = useScreenNow(balance.dataUpdatedAt);

  const title = (
    <View className="flex-row items-center gap-3">
      <Text variant="largeTitle" accessibilityRole="header" className="min-w-0 flex-1">
        {t('title')}
      </Text>
      <ProfileButton />
    </View>
  );

  if (balance.isPending) {
    return (
      <Screen>
        {title}
        <LoadingBlock label={t('loading')} />
      </Screen>
    );
  }
  const data = balance.data;
  // Sin saldo no hay nada que enseñar: X1 o X2 a pantalla completa. Con un saldo guardado, se
  // enseña ese y la franja X3 avisa de la conexión.
  if (!data) {
    return (
      <LoadFailureScreen
        error={balance.error}
        retrying={balance.isRefetching}
        onRetry={() => void balance.refetch()}
        onWriteUs={() => router.push(WRITE_US_HREF)}
      />
    );
  }
  const firstTime = isFirstTime(data);
  const showMissing = data.missingCents > 0 && data.availableCents > 0;
  // Con un aviso arriba, su tarjeta es la acción principal (una por pantalla, CLAUDE.md §0.8).
  const hideWithdraw =
    data.notice === 'payout_failed' || (data.notice === 'payout_in_flight' && !data.canWithdraw);

  return (
    <Screen refreshable className="gap-6">
      {title}
      <WalletCard
        title={t('wallet.title')}
        brand={tc('brand')}
        label={t('wallet.label')}
        amountCents={data.availableCents}
      >
        <WalletChips balance={data} />
      </WalletCard>

      <NoticeCard balance={data} now={now} />
      {showMissing ? <MissingCard balance={data} /> : null}

      {hideWithdraw ? null : (
        <View className="gap-2">
          <CoachMarkTarget
            id={TOUR_TARGETS.moneyWithdraw}
            params={
              data.minPayoutCents !== null ? { min: formatMoney(data.minPayoutCents) } : undefined
            }
          >
            <Button
              label={t('withdraw.button')}
              disabled={!data.canWithdraw}
              onPress={() => router.push(WITHDRAW_HREFS.start)}
            />
          </CoachMarkTarget>
          <WithdrawHint balance={data} />
          {showMissing ? (
            <Button
              variant="link"
              label={t('withdraw.otherVideo')}
              onPress={() => router.push(JOBS_HREF)}
            />
          ) : null}
        </View>
      )}

      {firstTime ? <HowMoneyArrives /> : <Pending />}

      <Section title={t('movements.title')}>
        <Movements now={now} />
      </Section>
    </Screen>
  );
}
