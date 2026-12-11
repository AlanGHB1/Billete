import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, FormCard, Lock, Screen, SheetHeader, Text } from '../../../ui';
import { readReturnTo, type ReturnToParams } from '../returnTo';

/**
 * S0b · «Solo estás mirando». Hoja que se abre al tocar un trabajo sin cuenta. Pasa el trabajo
 * (`returnTo` y su nombre) a Crear cuenta o Entrar, para volver a él al terminar (S0c, S0d).
 */
export function GuestSheetScreen() {
  const { t } = useTranslation('onboarding');
  const router = useRouter();
  const back = readReturnTo(useLocalSearchParams<ReturnToParams>());
  const params = back ? { returnTo: back.path, returnLabel: back.label } : {};
  const close = () => (router.canGoBack() ? router.back() : router.replace('/mirar'));

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('guest.sheetTitle')} onClose={close} />
      <View className="items-center gap-3 pt-2">
        <View className="h-20 w-20 items-center justify-center rounded-card bg-selected">
          <Lock size={36} color="link" />
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('guest.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('guest.body')}
        </Text>
      </View>
      <FormCard>
        <Text variant="body">{t('guest.note')}</Text>
      </FormCard>
      <View className="gap-3">
        <Button
          label={t('welcome.create')}
          onPress={() => router.replace({ pathname: '/crear-cuenta', params })}
        />
        <Button
          variant="soft"
          label={t('welcome.login')}
          onPress={() => router.replace({ pathname: '/entrar', params })}
        />
      </View>
    </Screen>
  );
}
