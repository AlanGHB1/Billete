import { formatMoney } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, FormCard, MoneyText, Screen, SheetHeader, Text, Trash } from '../../../ui';
import { LoadState } from '../components/LoadState';
import { useDeleteAccount, useDeletionCheck } from '../queries';

const WHAT_HAPPENS = ['what1', 'what2', 'what3'] as const;

/**
 * S6e · Borrar mi cuenta. Hoja desde Mis datos. Primero pregunta a la API cuánto dinero queda y si
 * se puede borrar ahora (`GET /v1/me/deletion-check`): la regla con saldo es la pregunta abierta
 * #6, así que la app **no** dice que el dinero se pierde (lo dice el mapa) y solo deja borrar si
 * la API lo permite. Con dinero, la acción principal es retirarlo; sin dinero, quedarse.
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const check = useDeletionCheck();
  const remove = useDeleteAccount();
  const errorText = useErrorText();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/perfil/mis-datos'));

  const confirm = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        if (router.canDismiss()) router.dismissAll();
        router.replace('/');
      },
    });

  const data = check.data;
  const hasMoney = data ? data.availableCents > 0 : false;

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
              <Text variant="headline">
                {t('delete.moneyLeft')}
                <MoneyText cents={data.availableCents} tone="money" variant="headline" />
              </Text>
              <Text variant="subhead" tone="secondary">
                {data.canDelete ? t('delete.moneyBody') : t('delete.blocked')}
              </Text>
              {data.pendingCents > 0 ? (
                <Text variant="subhead" tone="secondary">
                  {t('delete.pendingLeft', { amount: formatMoney(data.pendingCents) })}
                </Text>
              ) : null}
            </View>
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
            {/* Pendiente: llevar a «Mi dinero» (S5) cuando exista la pestaña; hoy cierra la hoja. */}
            <Button
              label={hasMoney ? t('delete.withdrawFirst') : t('delete.keep')}
              onPress={close}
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
