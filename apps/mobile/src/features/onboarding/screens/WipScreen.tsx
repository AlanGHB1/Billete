import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Header, Screen, Text } from '../../../ui';

export interface WipScreenProps {
  /** Nombre de la pantalla que llegará aquí: «Crear cuenta». */
  screenName: string;
  /** Tarea de la fase 2 que la construye. */
  task?: number;
  /** Fase del proyecto que la construye, si no es de la fase 2. */
  phase?: number;
  /** Sin «Atrás» ni «Volver»: para una pestaña, que no tiene a dónde volver. */
  inTab?: boolean;
}

/**
 * Pantalla provisional mientras se construye la de verdad. Solo existe para que los botones
 * lleven a algún sitio; cada tarea o fase la sustituye por la pantalla real.
 */
export function WipScreen({ screenName, task, phase, inTab = false }: WipScreenProps) {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const body =
    task !== undefined
      ? t('wip.body', { task })
      : phase !== undefined
        ? t('wip.bodyPhase', { phase })
        : t('wip.bodyLater');

  return (
    <Screen>
      {inTab ? null : <Header onBack={goBack} />}
      <View className="gap-3 pt-8">
        <Text variant="footnote" tone="secondary">
          {t('wip.title')}
        </Text>
        <Text variant="largeTitle" accessibilityRole="header">
          {screenName}
        </Text>
        <Text variant="body" tone="secondary">
          {body}
        </Text>
      </View>
      {inTab ? null : <Button variant="soft" label={t('wip.back')} onPress={goBack} />}
    </Screen>
  );
}
