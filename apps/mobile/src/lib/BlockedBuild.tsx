import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Screen, Text, Warning } from '../ui';

/**
 * Una app publicada sin dirección de la API (ver `resolveAppMode`): en vez de entrar en el modo
 * demo como si fuera la de verdad, se para aquí.
 */
export function BlockedBuild() {
  const { t } = useTranslation('common');
  return (
    <Screen centered offlineBanner={false}>
      <View className="flex-1 items-center justify-center gap-4">
        <View
          className="h-28 w-28 items-center justify-center rounded-card-large bg-danger-soft"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Warning size={48} color="danger" />
        </View>
        <Text variant="largeTitle" accessibilityRole="header" className="text-center">
          {t('blockedBuild.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('blockedBuild.body')}
        </Text>
      </View>
    </Screen>
  );
}
