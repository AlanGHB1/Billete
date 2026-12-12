import { formatCount, type JobDetail } from '@billete/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Chip, MoneyText, PastelGradient, Text } from '../../../ui';
import { PayLine } from './JobCard';

/**
 * «2. Cuánto te pagan» (S3): la tarifa y la calculadora «Si tu video llega a… ganas». Los montos
 * los calcula la API (`earningExamples`, decisiones.md #11): la app solo elige cuál mostrar.
 * En el pago por video no hay calculadora (la API la manda vacía).
 */
export function EarningsCalculator({
  pay,
  examples,
  viewWindowDays,
}: {
  pay: JobDetail['pay'];
  examples: JobDetail['earningExamples'];
  viewWindowDays?: number;
}) {
  const { t } = useTranslation('trabajos');
  // Empieza en el del medio (10.000 en el mapa).
  const [selected, setSelected] = useState(() => Math.floor(examples.length / 2));
  const example = examples[selected];

  return (
    <View className="gap-3 overflow-hidden rounded-card-large bg-card-base p-4">
      <PastelGradient />
      <PayLine pay={pay} short />
      {examples.length > 0 ? (
        <>
          <Text variant="subhead" tone="secondary">
            {t('detail.ifReaches')}
          </Text>
          <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
            {examples.map((item, index) => (
              <Chip
                key={item.views}
                accessibilityRole="radio"
                accessibilityLabel={t('detail.viewsOption', { views: formatCount(item.views) })}
                label={formatCount(item.views)}
                selected={index === selected}
                onPress={() => setSelected(index)}
                className="min-w-[88px] flex-1"
              />
            ))}
          </View>
          {example ? (
            <View accessible accessibilityLiveRegion="polite">
              <Text variant="subhead" tone="secondary">
                {t('detail.youEarn')}
              </Text>
              <MoneyText cents={example.earningsCents} tone="money" variant="display" />
            </View>
          ) : null}
        </>
      ) : null}
      {viewWindowDays ? (
        <Text variant="footnote" tone="secondary">
          {t('detail.window', { count: viewWindowDays })}
        </Text>
      ) : null}
    </View>
  );
}
