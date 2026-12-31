import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSignOut } from '../../auth';
import { Button, FormCard, Lock, Screen, SheetHeader, SignOut, Text } from '../../../ui';
import { maskPhone } from '../format';
import { useMe } from '../queries';

/**
 * S6f · ¿Cerrar sesión? Hoja desde Perfil. La acción principal es **quedarse** («Seguir con mi
 * sesión»), como en el mapa; «Cerrar sesión» anula la sesión en el servidor, la olvida en el
 * teléfono y vuelve a la Bienvenida (R1) sin dejar pantallas de la cuenta debajo.
 */
export function SignOutScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const me = useMe();
  const signOut = useSignOut();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));
  const phone = me.data?.phone?.e164;

  // Al olvidar la sesión, app/_layout quita todas las pantallas de la cuenta y deja la
  // Bienvenida (Stack.Protected): no hace falta navegar desde aquí.
  const confirm = () => signOut.mutate();

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('signOut.sheetTitle')} onClose={close} />
      <View className="items-center gap-3 pt-2">
        <View className="h-20 w-20 items-center justify-center rounded-card bg-danger-soft">
          <SignOut size={36} color="danger" />
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('signOut.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('signOut.body')}
        </Text>
      </View>
      <FormCard>
        <View className="flex-row gap-3" accessible>
          <Lock size={20} color="link" />
          <Text variant="body" className="min-w-0 flex-1">
            {phone ? t('signOut.noteWithPhone', { phone: maskPhone(phone) }) : t('signOut.note')}
          </Text>
        </View>
      </FormCard>
      <View className="gap-3">
        <Button label={t('signOut.stay')} onPress={close} disabled={signOut.isPending} />
        <Button
          variant="dangerSoft"
          label={t('signOut.confirm')}
          loading={signOut.isPending}
          onPress={confirm}
        />
      </View>
    </Screen>
  );
}
