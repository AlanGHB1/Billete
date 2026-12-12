import { formatMoney, type Balance } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Bubble, PastelGradient, ProgressBar, Text } from '../../../ui';
import { Swap } from './icons';

/**
 * S5·<5 «Te faltan $X para retirar»: el monto que falta, el mínimo y si lo que viene en camino
 * alcanza **los da la API** (`missingCents`, `minPayoutCents`, `pendingCoversMissing`). La barra
 * solo dibuja la proporción entre lo que tiene y el mínimo.
 */
export function MissingCard({ balance }: { balance: Balance }) {
  const { t } = useTranslation('dinero');
  const minimum = balance.minPayoutCents ?? 0;
  const progress = minimum > 0 ? balance.availableCents / minimum : 0;
  return (
    <View className="gap-3 overflow-hidden rounded-card bg-card-base p-4">
      <PastelGradient />
      <Text variant="title3" accessibilityRole="header">
        {t('missing.title', { amount: formatMoney(balance.missingCents) })}
      </Text>
      <View className="gap-1">
        <ProgressBar
          progress={progress}
          accessibilityLabel={t('missing.a11y', {
            current: formatMoney(balance.availableCents),
            minimum: formatMoney(minimum),
          })}
        />
        <View
          className="flex-row justify-between"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text variant="footnote" tone="secondary">
            {formatMoney(balance.availableCents)}
          </Text>
          <Text variant="footnote" tone="secondary">
            {formatMoney(minimum)}
          </Text>
        </View>
      </View>
      <Text variant="subhead" tone="secondary">
        {balance.pendingCoversMissing
          ? t('missing.pendingCovers', {
              minimum: formatMoney(minimum),
              pending: formatMoney(balance.pendingCents),
            })
          : t('missing.fromMinimum', { amount: formatMoney(minimum) })}
      </Text>
    </View>
  );
}

/** S5·0 «Así llega tu dinero» en 3 pasos. */
export function HowMoneyArrives() {
  const { t } = useTranslation('dinero');
  const steps = [t('howItArrives.step1'), t('howItArrives.step2'), t('howItArrives.step3')];
  return (
    <View className="gap-3 overflow-hidden rounded-card bg-card-base p-4">
      <PastelGradient />
      <Text variant="subhead" tone="secondary" className="font-semibold" accessibilityRole="header">
        {t('howItArrives.title')}
      </Text>
      {steps.map((step, index) => (
        <View key={step} accessible className="flex-row items-center gap-3">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-selected">
            <Text variant="headline" tone="link">
              {String(index + 1)}
            </Text>
          </View>
          <Text variant="body" className="min-w-0 flex-1">
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** «Aún no hay movimientos». */
export function EmptyMovements() {
  const { t } = useTranslation('dinero');
  return (
    <Bubble padded className="items-center gap-2 py-6">
      <View className="h-14 w-14 items-center justify-center rounded-card bg-bg">
        <Swap color="link" />
      </View>
      <Text variant="headline" className="text-center">
        {t('movements.empty')}
      </Text>
      <Text variant="subhead" tone="secondary" className="text-center">
        {t('movements.emptyHint')}
      </Text>
    </Bubble>
  );
}
