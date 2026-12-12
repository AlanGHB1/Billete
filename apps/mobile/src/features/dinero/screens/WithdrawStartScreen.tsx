import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button, Screen, Text } from '../../../ui';
import { FlowHeader } from '../components/FlowHeader';
import { ErrorBlock, LoadingBlock } from '../components/LoadStates';
import { useBalance, useKyc, usePayoutAccounts } from '../queries';
import { MONEY_HREF, WITHDRAW_HREFS } from '../routes';

/**
 * «Retirar mi dinero»: decide el primer paso según lo que dice la API (flujos.md § 4):
 * sin «Tus datos» → S5a; sin cuenta para cobrar → S5a2; si no, S5b.
 */
export function WithdrawStartScreen() {
  const { t } = useTranslation('dinero');
  const router = useRouter();
  const balance = useBalance();
  const kyc = useKyc();
  const accounts = usePayoutAccounts();
  const close = () => router.dismissTo(MONEY_HREF);

  const failed = [balance, kyc, accounts].find((query) => query.isError);
  if (failed) {
    return (
      <Screen className="gap-6">
        <FlowHeader step={null} onClose={close} />
        <ErrorBlock
          title={t('loadError')}
          error={failed.error}
          onRetry={() => {
            void balance.refetch();
            void kyc.refetch();
            void accounts.refetch();
          }}
        />
      </Screen>
    );
  }
  if (!balance.data || !kyc.data || !accounts.data) {
    return (
      <Screen className="gap-6">
        <FlowHeader step={null} onClose={close} />
        <LoadingBlock label={t('flow.deciding')} />
      </Screen>
    );
  }

  if (!balance.data.canWithdraw) {
    return (
      <Screen className="gap-6">
        <FlowHeader step={null} onClose={close} />
        <Text variant="body">{t('flow.notYet')}</Text>
        <Button label={t('flow.backToMoney')} onPress={close} />
      </Screen>
    );
  }

  const needsKyc = kyc.data.status === 'missing';
  const needsAccount = accounts.data.items.length === 0;
  if (needsKyc) {
    const de = needsAccount ? '3' : '2';
    return <Redirect href={{ pathname: WITHDRAW_HREFS.kyc, params: { paso: '1', de } }} />;
  }
  if (needsAccount) {
    return <Redirect href={{ pathname: WITHDRAW_HREFS.account, params: { paso: '1', de: '2' } }} />;
  }
  return <Redirect href={WITHDRAW_HREFS.amount} />;
}
