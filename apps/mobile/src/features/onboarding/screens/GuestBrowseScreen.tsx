import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, FormCard, Header, Screen, Text } from '../../../ui';

/**
 * S0a · Trabajos sin cuenta (provisional). La lista de verdad llega con la fase 3 (`GET /v1/
 * campaigns`). Mientras tanto hay un solo trabajo de ejemplo, con el nombre del mapa, para probar
 * el recorrido: tocarlo abre S0b y, al crear la cuenta, se vuelve a ese trabajo.
 */
export function GuestBrowseScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const openSample = () =>
    router.push({
      pathname: '/solo-mirando',
      params: { returnTo: '/trabajo/ejemplo', returnLabel: t('guest.sampleJob') },
    });

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('guest.browseTitle')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('guest.browseSubtitle')}
          </Text>
        </View>
      </View>

      <FormCard>
        <Text variant="title3" className="font-bold">
          {t('guest.sampleJob')}
        </Text>
        <Button label={t('guest.sampleCta')} onPress={openSample} />
      </FormCard>

      <Text variant="footnote" tone="secondary" className="px-2">
        {t('guest.browseWip')}
      </Text>
    </Screen>
  );
}
