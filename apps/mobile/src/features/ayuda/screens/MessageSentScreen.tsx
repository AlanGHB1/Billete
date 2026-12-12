import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ChatBubble, Screen, Text } from '../../../ui';

/**
 * S7b · ¡Mensaje enviado! «Volver a Ayuda» es la única acción. El número llega como parámetro
 * desde Escríbenos (ya con formato para leer).
 */
export function MessageSentScreen() {
  const { t } = useTranslation('ayuda');
  const router = useRouter();
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const back = () => (router.canDismiss() ? router.dismissTo('/ayuda') : router.replace('/ayuda'));

  return (
    <Screen centered className="gap-6">
      <View className="flex-1 items-center justify-center gap-4">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-selected">
          <ChatBubble size={44} color="link" />
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('sent.title')}
        </Text>
        {phone ? (
          <Text variant="body" tone="secondary" className="text-center">
            {t('sent.body', { phone })}
          </Text>
        ) : null}
        <Text variant="subhead" tone="secondary" className="text-center">
          {t('sent.inApp')}
        </Text>
      </View>
      <Button label={t('sent.back')} onPress={back} />
    </Screen>
  );
}
