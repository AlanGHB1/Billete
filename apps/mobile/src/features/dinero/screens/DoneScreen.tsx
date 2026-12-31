import { formatMoney } from '@billete/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Check, Screen, Text } from '../../../ui';
import { ErrorBlock, LoadingBlock } from '../components/LoadStates';
import { etaKey } from '../format';
import { usePayout } from '../queries';
import { HOME_HREF, MONEY_HREF, payoutHref } from '../routes';

/**
 * S5c · ¡Listo! «Te mandamos $X a tu PayPal. Llega en 1 o 2 días.» El monto es lo que llega
 * (`netCents`, ya sin comisión) y el plazo, el de la API (`etaTextKey`).
 */
export function DoneScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const payout = usePayout(id);

  if (!id) return <Redirect href={MONEY_HREF} />;
  if (payout.isPending) {
    return (
      <Screen>
        <LoadingBlock label={t('loading')} />
      </Screen>
    );
  }
  if (payout.isError) {
    return (
      <Screen>
        <ErrorBlock
          title={t('loadError')}
          error={payout.error}
          onRetry={() => void payout.refetch()}
        />
        <Button
          variant="link"
          label={t('flow.backToMoney')}
          onPress={() => router.dismissTo(MONEY_HREF)}
        />
      </Screen>
    );
  }

  const data = payout.data;
  const eta = etaKey(data.etaTextKey);
  return (
    <Screen className="flex-grow justify-between gap-10">
      <View className="flex-1 items-center justify-center gap-4 pt-16">
        <View
          className="h-28 w-28 items-center justify-center rounded-full bg-money"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Check size={56} color="onAction" />
        </View>
        <Text variant="largeTitle" accessibilityRole="header" className="text-center">
          {t('done.title')}
        </Text>
        <Text variant="title3" tone="secondary" className="text-center font-normal">
          {eta
            ? t('done.sentEta', {
                amount: formatMoney(data.netCents),
                method: t(`methods.${data.method}`),
                eta: t(`eta.${eta}.arrives`),
              })
            : t('done.sent', {
                amount: formatMoney(data.netCents),
                method: t(`methods.${data.method}`),
              })}
        </Text>
        <Text variant="subhead" tone="secondary" className="text-center">
          {t('done.notify')}
        </Text>
      </View>
      <View className="gap-2">
        <Button label={t('done.home')} onPress={() => router.dismissTo(HOME_HREF)} />
        <Button
          variant="link"
          label={t('done.track')}
          onPress={() => router.replace(payoutHref(data.id))}
        />
      </View>
    </Screen>
  );
}
