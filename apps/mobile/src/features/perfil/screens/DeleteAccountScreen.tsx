import { formatMoney } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { isApiError } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, FormCard, MoneyText, Screen, SheetHeader, Text, Trash } from '../../../ui';
import { MONEY_HREF } from '../../dinero';
import { LoadState } from '../components/LoadState';
import { useDeleteAccount, useDeletionCheck } from '../queries';

const WHAT_HAPPENS = ['what1', 'what2', 'what3'] as const;

/**
 * S6e · Borrar mi cuenta. Hoja desde Mis datos. Primero pregunta a la API cuánto dinero queda y si
 * se puede borrar ahora (`GET /v1/me/deletion`). Con dinero, el aviso en ámbar y la acción
 * principal es retirarlo; sin dinero, quedarse. Con un retiro en camino (`blockedBy`) no se puede.
 * Al borrar, la app repite el dinero que mostró: si cambió (`ACCOUNT_BALANCE_CHANGED`), lo vuelve
 * a pedir para enseñar el nuevo. Qué pasa con ese dinero es la pregunta abierta #27: la app no
 * dice que «se pierde».
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const check = useDeletionCheck();
  const remove = useDeleteAccount();
  const errorText = useErrorText();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/perfil/mis-datos'));
  const goToMoney = () => {
    if (router.canDismiss()) router.dismissAll();
    router.navigate(MONEY_HREF);
  };

  const data = check.data;
  const hasMoney = data?.hasMoney ?? false;

  const confirm = () => {
    if (!data) return;
    remove.mutate(
      {
        acknowledgedAvailableCents: data.availableCents,
        acknowledgedPendingCents: data.pendingCents,
      },
      {
        onSuccess: () => {
          if (router.canDismiss()) router.dismissAll();
          router.replace('/');
        },
        onError: (error) => {
          if (isApiError(error, 'ACCOUNT_BALANCE_CHANGED')) void check.refetch();
        },
      },
    );
  };

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('delete.sheetTitle')} onClose={close} />
      <View className="items-center gap-3 pt-2">
        <View className="h-20 w-20 items-center justify-center rounded-card bg-danger-soft">
          <Trash size={36} color="danger" />
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('delete.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('delete.body')}
        </Text>
      </View>

      {!data ? (
        <LoadState error={check.error} onRetry={() => void check.refetch()} />
      ) : (
        <>
          {hasMoney ? (
            <View className="gap-1 rounded-card border border-pending bg-surface p-4" accessible>
              {data.availableCents > 0 ? (
                <Text variant="headline">
                  {t('delete.moneyLeft')}
                  <MoneyText cents={data.availableCents} tone="money" variant="headline" />
                </Text>
              ) : null}
              {data.pendingCents > 0 ? (
                <Text variant="subhead" tone="secondary">
                  {t('delete.pendingLeft', { amount: formatMoney(data.pendingCents) })}
                </Text>
              ) : null}
              <Text variant="subhead" tone="secondary">
                {t('delete.moneyBody')}
              </Text>
            </View>
          ) : null}

          {data.blockedBy ? (
            <Text variant="subhead" tone="secondary" accessibilityRole="alert">
              {t('delete.blocked')}
            </Text>
          ) : null}

          <FormCard className="gap-3">
            <Text variant="subhead" tone="secondary" className="font-semibold">
              {t('delete.whatTitle')}
            </Text>
            {WHAT_HAPPENS.map((key) => (
              <View key={key} className="flex-row gap-3">
                <Text variant="body" tone="secondary" accessibilityElementsHidden>
                  •
                </Text>
                <Text variant="body" className="min-w-0 flex-1">
                  {t(`delete.${key}`)}
                </Text>
              </View>
            ))}
          </FormCard>

          {remove.error ? (
            <Text variant="subhead" tone="danger" accessibilityRole="alert">
              {errorText(remove.error)}
            </Text>
          ) : null}

          <View className="gap-3">
            {/* Con dinero, «Primero retirar mi dinero» lleva a Mi dinero (S5); sin dinero, cierra. */}
            <Button
              label={hasMoney ? t('delete.withdrawFirst') : t('delete.keep')}
              onPress={hasMoney ? goToMoney : close}
              disabled={remove.isPending}
            />
            <Button
              variant="dangerSoft"
              label={t('delete.confirm')}
              loading={remove.isPending}
              disabled={!data.canDelete}
              onPress={confirm}
            />
          </View>
        </>
      )}
    </Screen>
  );
}
