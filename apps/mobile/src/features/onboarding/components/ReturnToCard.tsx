import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { ArrowRight, FormCard, Text } from '../../../ui';

/** S0c y S0d: «Después te llevamos a · Streamer de Warzone», encima del formulario. */
export function ReturnToCard({ label }: { label: string }) {
  const { t } = useTranslation('onboarding');
  return (
    <FormCard className="flex-row items-center gap-3 py-3">
      <View
        className="min-w-0 flex-1 gap-0.5"
        accessible
        accessibilityLabel={t('guest.returnToA11y', { label })}
      >
        <Text variant="footnote" tone="secondary">
          {t('guest.returnTo')}
        </Text>
        <Text variant="headline">{label}</Text>
      </View>
      <ArrowRight size={20} color="link" />
    </FormCard>
  );
}
