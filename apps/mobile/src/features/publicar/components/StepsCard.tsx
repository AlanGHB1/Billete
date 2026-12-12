import type { JobStep } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { cx, FormCard, Text } from '../../../ui';
import { NumberBadge } from './Tiles';

/** «Cómo hacer tu video»: los pasos del trabajo, numerados (S4, S4·fin y S4f sin video). */
export function StepsCard({ steps }: { steps: JobStep[] }) {
  const { t } = useTranslation('publicar');
  if (steps.length === 0) return null;
  return (
    <FormCard className="gap-0 py-1">
      {steps.map((step, index) => (
        <View
          key={step.id}
          accessible
          accessibilityLabel={t('myWork.stepA11y', {
            number: index + 1,
            title: step.title,
            body: step.body,
          })}
          className={cx(
            'flex-row gap-3 py-3',
            index < steps.length - 1 && 'border-b border-separator',
          )}
        >
          <NumberBadge number={index + 1} />
          <View className="min-w-0 flex-1 gap-1">
            <Text variant="headline">{step.title}</Text>
            <Text variant="subhead" tone="secondary">
              {step.body}
            </Text>
          </View>
        </View>
      ))}
    </FormCard>
  );
}
