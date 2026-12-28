import { formatMoney } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { tourHref } from '../../../lib/tours';
import { useCountryChoice } from '../countries';
import { useCountryCatalog } from '../queries';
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
 * adelante desde Ayuda (fase 8). «Haz el recorrido» abre el recorrido guiado (A1–A4). El video de
 * 30 s llega cuando haya un video real.
 *
 * Sin «Atrás» al llegar de Crear cuenta: volver al formulario ya no tiene sentido.
 * Con `?from=help` (Ayuda) sí lo lleva.
 */
export function HowItWorksScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const { from, returnTo, country } = useLocalSearchParams<{
    from?: string;
    returnTo?: string;
    /** País de la cuenta, cuando se abre desde Ayuda (ya con sesión). */
    country?: string;
  }>();
  // El mínimo de retiro del país de la persona lo da la API (CLAUDE.md §0.3 y §11). Mientras no
  // llega, o si no se sabe el país, el paso 3 se dice sin la cifra.
  const confirmedCode = useCountryChoice((s) => s.confirmed);
  const catalog = useCountryCatalog();
  const minPayoutCents = catalog.find(country ?? confirmedCode)?.minPayoutCents;
  const step3Body =
    minPayoutCents != null
      ? t('howItWorks.step3Body', { amount: formatMoney(minPayoutCents) })
      : t('howItWorks.step3BodyShort');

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
                {step.n === 3 ? step3Body : t(`howItWorks.step${step.n}Body`)}
              </Text>
            </View>
          </View>
        ))}
      </FormCard>

      <View className="gap-2">
        <Button
          label={t('howItWorks.start')}
          // Al trabajo del que venía (S0c) o a Inicio.
          onPress={() => router.replace(safeReturnTo(returnTo) ?? '/inicio')}
        />
        {/* Recorrido guiado «Así funciona» (A1–A4) sobre las pantallas reales. */}
        <Button
          variant="link"
          label={t('howItWorks.tour')}
          onPress={() => router.push(tourHref('asi-funciona'))}
        />
      </View>
    </Screen>
  );
}
