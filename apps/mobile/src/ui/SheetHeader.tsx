import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { IconButton } from './IconButton';
import { Close } from './icons';
import { Text } from './Text';

/**
 * Arriba de una hoja (R2c Términos, R2f País, S0b): asa, título pequeño en gris y «✕».
 * La hoja en sí la abre la navegación (`presentation: 'modal'`).
 */
export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useTranslation('common');
  return (
    <View className="gap-2">
      <View
        className="h-1.5 w-10 self-center rounded-full bg-fill"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <View className="flex-row items-center justify-between gap-2">
        {/* flex-1: con letra grande el título baja de línea y el «✕» sigue a la vista. */}
        <Text variant="subhead" tone="secondary" className="flex-1 font-semibold">
          {title}
        </Text>
        <IconButton
          accessibilityLabel={t('actions.close')}
          icon={<Close size={20} color="text2" />}
          onPress={onClose}
          className="bg-fill"
        />
      </View>
    </View>
  );
}
