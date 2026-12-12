import type { NextStepResponse } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Check, cx, PastelGradient, Text } from '../../../ui';
import { JobTile } from './JobTile';

const STEPS = ['choose', 'publish', 'collect'] as const;
type StepKey = (typeof STEPS)[number];
type StepState = 'done' | 'current' | 'next';

function Step({ index, step, state }: { index: number; step: StepKey; state: StepState }) {
  const { t } = useTranslation('trabajos');
  const label = t(`home.nextStep.steps.${step}`);
  return (
    <View
      accessible
      accessibilityLabel={t('home.nextStep.stepA11y', {
        number: index + 1,
        label,
        state: t(`home.nextStep.stepState.${state}`),
      })}
      className="flex-1 items-center gap-1"
    >
      <View
        className={cx(
          'h-9 w-9 items-center justify-center rounded-full',
          state === 'done' && 'bg-selected',
          state === 'current' && 'bg-action',
          state === 'next' && 'bg-fill',
        )}
      >
        {state === 'done' ? (
          <Check size={18} color="link" />
        ) : (
          <Text
            variant="headline"
            tone={state === 'current' ? 'onAction' : 'secondary'}
            className="font-bold"
          >
            {index + 1}
          </Text>
        )}
      </View>
      <Text
        variant="callout"
        tone={state === 'current' ? 'default' : 'secondary'}
        className={cx('text-center', state === 'current' && 'font-bold')}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * «Tu siguiente paso» (S1, S1·0): Elige → Publica → Cobra, con el paso actual marcado, qué hacer
 * y un botón. Lo decide la API (`GET /v1/me/next-step`). «Cobra» llega con el saldo (fase 6).
 */
export function NextStepCard({
  nextStep,
  onChoose,
  onPublish,
}: {
  nextStep: NextStepResponse;
  onChoose: () => void;
  onPublish: (jobId: string) => void;
}) {
  const { t } = useTranslation('trabajos');
  const current = STEPS.indexOf(nextStep.step);
  const stateOf = (index: number): StepState =>
    index < current ? 'done' : index === current ? 'current' : 'next';

  return (
    <View className="gap-4 overflow-hidden rounded-card-large bg-card-base p-4">
      <PastelGradient />
      <View className="flex-row border-b border-separator pb-4">
        {STEPS.map((step, index) => (
          <Step key={step} index={index} step={step} state={stateOf(index)} />
        ))}
      </View>
      {nextStep.step === 'choose' ? (
        <>
          <View className="flex-row items-center gap-3">
            <JobTile category="clip" />
            <View className="min-w-0 flex-1 gap-1">
              <Text variant="title3" className="font-bold">
                {t('home.nextStep.choose.title')}
              </Text>
              <Text variant="body" tone="secondary">
                {t('home.nextStep.choose.body')}
              </Text>
            </View>
          </View>
          <Button label={t('home.nextStep.choose.cta')} onPress={onChoose} />
        </>
      ) : (
        <>
          <View className="flex-row items-center gap-3">
            <JobTile category={nextStep.job.category} imageUrl={nextStep.job.imageUrl} />
            <View className="min-w-0 flex-1 gap-1">
              <Text variant="title3" className="font-bold">
                {t('home.nextStep.publish.title')}
              </Text>
              <Text variant="body" tone="secondary">
                {t('home.nextStep.publish.body', { title: nextStep.job.title })}
              </Text>
            </View>
          </View>
          <Button
            label={t('home.nextStep.publish.cta')}
            onPress={() => onPublish(nextStep.job.id)}
          />
        </>
      )}
    </View>
  );
}
