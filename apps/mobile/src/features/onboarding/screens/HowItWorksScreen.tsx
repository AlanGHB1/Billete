import { formatMoney } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { safeReturnTo } from '../returnTo';
import {
  Button,
  cx,
  Dollar,
  FormCard,
  Header,
  Screen,
  Search,
  Smartphone,
  Text,
} from '../../../ui';

/**
 * Mínimo de retiro (decisión de Alan: $10). Copiado del seed base (`MIN_PAYOUT_CENTS`).
 * Provisional: en la tarea 6 lo da la API, que es quien decide (CLAUDE.md §0.4).
 */
const MIN_PAYOUT_CENTS_PROVISIONAL = 1000;

interface Step {
  n: 1 | 2 | 3;
  icon: ReactNode;
  /** Fondo de la ficha del icono: lila de selección o, para cobrar, el verde suave del dinero. */
  tileClass: string;
}

const STEPS: readonly Step[] = [
  { n: 1, icon: <Search size={26} color="link" />, tileClass: 'bg-selected' },
  { n: 2, icon: <Smartphone size={26} color="link" />, tileClass: 'bg-selected' },
  { n: 3, icon: <Dollar size={26} color="money" />, tileClass: 'bg-money-soft' },
];

/**
 * R3 · Así funciona: se ve una vez, justo después de crear la cuenta (decisión de Alan), y más
 * adelante desde Ayuda (fase 8). El video de 30 s y «Haz el recorrido» llegan en la fase 9.
 *
 * Sin «Atrás» al llegar de Crear cuenta: volver al formulario ya no tiene sentido.
 * Con `?from=help` (Ayuda) sí lo lleva.
 */
export function HowItWorksScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const { from, returnTo } = useLocalSearchParams<{ from?: string; returnTo?: string }>();
  const amount = formatMoney(MIN_PAYOUT_CENTS_PROVISIONAL);

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        {from === 'help' ? <Header onBack={() => router.back()} /> : null}
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('howItWorks.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('howItWorks.subtitle')}
          </Text>
        </View>
      </View>

      <FormCard className="gap-0 py-2">
        {STEPS.map((step, index) => (
          <View
            key={step.n}
            accessible
            className={cx(
              'flex-row gap-4 py-4',
              index < STEPS.length - 1 && 'border-b border-separator',
            )}
          >
            <View
              className={cx('h-14 w-14 items-center justify-center rounded-field', step.tileClass)}
            >
              {step.icon}
            </View>
            <View className="min-w-0 flex-1 gap-1">
              <Text variant="caption" tone="link" className="font-bold">
                {t('howItWorks.stepLabel', { n: step.n })}
              </Text>
              <Text variant="title3" className="font-bold">
                {t(`howItWorks.step${step.n}Title`)}
              </Text>
              <Text variant="subhead" tone="secondary">
                {step.n === 3
                  ? t('howItWorks.step3Body', { amount })
                  : t(`howItWorks.step${step.n}Body`)}
              </Text>
            </View>
          </View>
        ))}
      </FormCard>

      <Button
        label={t('howItWorks.start')}
        // Al trabajo del que venía (S0c) o a Inicio, que llega en la fase 3 (hoy provisional).
        onPress={() => router.replace(safeReturnTo(returnTo) ?? '/inicio')}
      />
    </Screen>
  );
}
