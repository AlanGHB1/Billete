import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useScreenNow } from '../../../hooks/useScreenNow';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Header, Screen, Text } from '../../../ui';
import { ErrorBlock, LoadingBlock } from '../components/LoadStates';
import { PayoutFailedCard, PayoutTracker } from '../components/PayoutCards';
import { usePayout } from '../queries';
import { MONEY_HREF, WITHDRAW_HREFS, WRITE_US_HREF } from '../routes';

/**
 * S5·→ «Retiro en camino» (desde S5c «Ver cómo va mi retiro») y S5·! si falló. Lee el retiro con
 * `GET /v1/payouts/:id`; el estado y las fechas son los de la API.
 */
export function PayoutScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const payout = usePayout(id);
  const now = useScreenNow(payout.dataUpdatedAt);

  const back = () => (router.canGoBack() ? router.back() : router.replace(MONEY_HREF));

  if (!id) return <Redirect href={MONEY_HREF} />;

  let body;
  if (payout.isPending) {
    body = <LoadingBlock label={t('loading')} />;
  } else if (payout.isError) {
    body = (
      <ErrorBlock
        title={t('loadError')}
        error={payout.error}
        onRetry={() => void payout.refetch()}
      />
    );
  } else if (payout.data.status === 'failed' || payout.data.status === 'reversed') {
    body = (
      <PayoutFailedCard
        payout={payout.data}
        onFix={() => router.push({ pathname: WITHDRAW_HREFS.account, params: { corregir: '1' } })}
      />
    );
  } else {
    body = (
      <PayoutTracker payout={payout.data} now={now} onWrite={() => router.push(WRITE_US_HREF)} />
    );
  }

  return (
    <Screen refreshable className="gap-6">
      <View className="gap-2">
        <Header onBack={back} />
        <Text variant="largeTitle" accessibilityRole="header">
          {t('payout.screenTitle')}
        </Text>
      </View>
      {body}
    </Screen>
  );
}
