import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Close, IconButton, Text } from '../../../ui';
import type { FlowStep } from '../routes';

/**
 * Arriba de cada paso de «Retirar» (S5a, S5a2, S5b): «Retirar mi dinero · 1 de 3» y «✕».
 * Sin asa: las pantallas se abren como pantallas normales hasta que el coordinador las haga hoja.
 */
export function FlowHeader({ step, onClose }: { step: FlowStep | null; onClose: () => void }) {
  const { t } = useTranslation('dinero');
  const { t: tc } = useTranslation('common');
  return (
    <View className="min-h-11 flex-row items-center justify-between gap-2">
      <Text variant="subhead" tone="secondary" className="flex-1 font-semibold">
        {step ? t('flow.step', { current: step.current, total: step.total }) : t('flow.label')}
      </Text>
      <IconButton
        accessibilityLabel={tc('actions.close')}
        icon={<Close size={20} color="text2" />}
        onPress={onClose}
        className="bg-fill"
      />
    </View>
  );
}
