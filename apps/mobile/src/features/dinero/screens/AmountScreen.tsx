import { formatMoney } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { isApiError, newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, Chip, Screen, StatusPill, Text, WalletCard } from '../../../ui';
import { FlowHeader } from '../components/FlowHeader';
import { ErrorBlock, InlineError, LoadingBlock } from '../components/LoadStates';
import { PayoutOption } from '../components/PayoutOption';
import { etaKey } from '../format';
import {
  useBalance,
  usePayoutAccounts,
  usePayoutMethods,
  useRefreshWithdrawData,
  useRequestPayout,
} from '../queries';
import { MONEY_HREF, stepOf, WITHDRAW_HREFS } from '../routes';

type AmountChoice = 'minimum' | 'all';

/** Errores tras los que lo que se ve ya no vale: se vuelve a pedir a la API. */
const STALE_ERRORS = ['INSUFFICIENT_FUNDS', 'PAYOUT_BELOW_MINIMUM', 'KYC_REQUIRED'];

/**
 * S5b · ¿Cuánto y a dónde? Una sola pantalla: la Billetera, los montos rápidos, la cuenta y
 * «Retirar $X». `POST /v1/payouts` con `Idempotency-Key`.
 *
 * Montos rápidos (pregunta abierta #1): la API no los propone, así que solo se ofrecen el
 * **mínimo** del método (`minPayoutCents`) y **«Todo»** (`availableCents`), los dos de la API.
 * La comisión también es de la API (`feeCents`) y la descuenta ella: aquí no se hace ninguna cuenta.
 */
export function AmountScreen() {
  const { t } = useTranslation('dinero');
  const { t: tc } = useTranslation('common');
  const router = useRouter();
  const params = useLocalSearchParams<{ paso?: string; de?: string }>();
  const step = stepOf(params.paso, params.de);
  const balance = useBalance();
  const accounts = usePayoutAccounts();
  const methods = usePayoutMethods();
  const request = useRequestPayout();
  const refresh = useRefreshWithdrawData();
  const errorText = useErrorText();
  const [choice, setChoice] = useState<AmountChoice>('all');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const close = () => router.dismissTo(MONEY_HREF);
  const header = (
    <View className="gap-4">
      <FlowHeader step={step} onClose={close} />
      <Text variant="title1" accessibilityRole="header">
        {t('amount.title')}
      </Text>
    </View>
  );

  const failed = [balance, accounts, methods].find((query) => query.isError);
  if (failed) {
    return (
      <Screen className="gap-6">
        {header}
        <ErrorBlock
          title={t('loadError')}
          error={failed.error}
          onRetry={() => {
            void balance.refetch();
            void accounts.refetch();
            void methods.refetch();
          }}
        />
      </Screen>
    );
  }
  if (!balance.data || !accounts.data || !methods.data) {
    return (
      <Screen className="gap-6">
        {header}
        <LoadingBlock label={t('loading')} />
      </Screen>
    );
  }

  const wallet = balance.data;
  // Solo las cuentas cuyo método funciona hoy en el país.
  const usable = accounts.data.items.flatMap((account) => {
    const option = methods.data.items.find((item) => item.method === account.method);
    return option ? [{ account, option }] : [];
  });
  const selected =
    usable.find(({ account }) => account.id === chosenId) ??
    usable.find(({ account }) => account.isPrimary) ??
    usable[0];

  const kycMissing = request.isError && isApiError(request.error, 'KYC_REQUIRED');
  const actionError = request.isError ? errorText(request.error) : undefined;

  if (!selected) {
    return (
      <Screen className="gap-6">
        {header}
        <Text variant="body">{t('amount.noAccounts')}</Text>
        <Button
          label={t('amount.addAccount')}
          onPress={() => router.replace(WITHDRAW_HREFS.account)}
        />
      </Screen>
    );
  }

  const minimum = selected.option.minPayoutCents;
  const available = wallet.availableCents;
  const canWithdraw = wallet.canWithdraw && available >= minimum;
  const showMinimumChip = minimum < available;
  const amountCents = choice === 'minimum' && showMinimumChip ? minimum : available;

  const clearError = () => {
    if (request.isError) request.reset();
  };

  const submit = () => {
    const input = { payoutAccountId: selected.account.id, amountCents };
    const body = JSON.stringify(input);
    const previous = attempt.current;
    const key = previous && previous.body === body ? previous.key : newIdempotencyKey();
    attempt.current = { body, key };
    request.mutate(
      { input, idempotencyKey: key },
      {
        onSuccess: (payout) =>
          router.replace({ pathname: WITHDRAW_HREFS.done, params: { id: payout.id } }),
        onError: (error) => {
          if (STALE_ERRORS.some((code) => isApiError(error, code))) void refresh();
        },
      },
    );
  };

  return (
    <Screen className="gap-6">
      {header}

      <WalletCard
        title={t('wallet.title')}
        brand={tc('brand')}
        label={t('wallet.label')}
        amountCents={available}
      >
        {wallet.thisWeekCents > 0 ? (
          <StatusPill
            tone="money"
            label={t('wallet.thisWeek', {
              amount: formatMoney(wallet.thisWeekCents, { sign: 'always' }),
            })}
          />
        ) : null}
        {wallet.pendingCents > 0 ? (
          <StatusPill
            tone="pending"
            label={t('wallet.onTheWay', { amount: formatMoney(wallet.pendingCents) })}
          />
        ) : null}
      </WalletCard>

      {canWithdraw ? (
        <View
          className="flex-row flex-wrap gap-3"
          accessibilityRole="radiogroup"
          accessibilityLabel={t('amount.quickLabel')}
        >
          {showMinimumChip ? (
            <Chip
              accessibilityRole="radio"
              label={t('amount.minimum', { amount: formatMoney(minimum) })}
              selected={choice === 'minimum'}
              onPress={() => {
                setChoice('minimum');
                clearError();
              }}
              className="min-h-14 flex-1"
            />
          ) : null}
          <Chip
            accessibilityRole="radio"
            label={t('amount.all')}
            accessibilityLabel={t('amount.allA11y', { amount: formatMoney(available) })}
            selected={choice === 'all' || !showMinimumChip}
            onPress={() => {
              setChoice('all');
              clearError();
            }}
            className="min-h-14 flex-1"
          />
        </View>
      ) : (
        <Text variant="body">{t('flow.notYet')}</Text>
      )}

      <View className="gap-3">
        <Text variant="title3" accessibilityRole="header">
          {t('amount.whereTitle')}
        </Text>
        <View
          className="gap-3"
          accessibilityRole="radiogroup"
          accessibilityLabel={t('amount.whereTitle')}
        >
          {usable.map(({ account, option }) => {
            const optionEta = etaKey(option.etaTextKey);
            const fee = option.feeCents > 0 ? formatMoney(option.feeCents) : null;
            let detail = account.destinationMasked;
            if (optionEta) {
              const etaText = t(`eta.${optionEta}.inline`);
              detail = fee
                ? t('amount.optionDetailFee', { destination: detail, eta: etaText, fee })
                : t('amount.optionDetail', { destination: detail, eta: etaText });
            }
            return (
              <PayoutOption
                key={account.id}
                method={account.method}
                detail={detail}
                selected={account.id === selected.account.id}
                onPress={() => {
                  setChosenId(account.id);
                  clearError();
                }}
              />
            );
          })}
        </View>
      </View>

      <InlineError message={actionError} />
      {kycMissing ? (
        <Button
          variant="soft"
          label={t('amount.completeKyc')}
          // replace: al guardar, «Tus datos» vuelve a este paso sin dejar otra copia debajo.
          onPress={() => router.replace(WITHDRAW_HREFS.kyc)}
        />
      ) : null}

      {canWithdraw ? (
        <Button
          label={t('amount.submit', { amount: formatMoney(amountCents) })}
          loading={request.isPending}
          onPress={submit}
        />
      ) : (
        <Button label={t('flow.backToMoney')} onPress={close} />
      )}
    </Screen>
  );
}
