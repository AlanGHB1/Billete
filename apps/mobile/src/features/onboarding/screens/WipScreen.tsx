import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Screen, Text } from '../../../ui';

export interface WipScreenProps {
  /** Nombre de la pantalla que llegará aquí: «Crear cuenta». */
  screenName: string;
  /** Número de la tarea de la fase 2 que la construye. */
  task: number;
}

/**
 * Pantalla provisional mientras se construye la de verdad (fase 2). Solo existe para que los
 * botones de la Bienvenida lleven a algún sitio; cada tarea la sustituye por la pantalla real.
 */
export function WipScreen({ screenName, task }: WipScreenProps) {
  const { t } = useTranslation('onboarding');
  const router = useRouter();

  return (
    <Screen className="justify-center pt-16">
      <View className="gap-3">
        <Text variant="footnote" tone="secondary">
          {t('wip.title')}
        </Text>
        <Text variant="largeTitle" accessibilityRole="header">
          {screenName}
        </Text>
        <Text variant="body" tone="secondary">
          {t('wip.body', { task })}
        </Text>
      </View>
      <Button
        variant="soft"
        label={t('wip.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </Screen>
  );
}
