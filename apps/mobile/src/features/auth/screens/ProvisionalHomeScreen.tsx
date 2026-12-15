import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Screen, Text } from '../../../ui';
import { useAuthSession, useSignOut } from '../queries';
import { useSessionStore } from '../session';

/**
 * Inicio provisional (tarea 6): muestra con qué cuenta se entró y deja cerrar la sesión para
 * probar el login. Inicio (S1) llega en la fase 3; «Cerrar sesión» de verdad vive en Perfil (S6f).
 */
export function ProvisionalHomeScreen() {
  const { t } = useTranslation('auth');
  const signedIn = useSessionStore((s) => s.signedIn);
  const session = useAuthSession();
  const signOut = useSignOut();

  // Sin sesión (o al cerrarla) se vuelve a la Bienvenida.
  if (!signedIn) return <Redirect href="/" />;

  const user = session.data?.user;
  const name = user?.firstName ?? user?.name;

  return (
    <Screen>
      <View className="gap-3 pt-8">
        <Text variant="footnote" tone="secondary">
          {t('home.wip')}
        </Text>
        <Text variant="largeTitle" accessibilityRole="header">
          {t('home.title')}
        </Text>
        <Text variant="body">{name ? t('home.signedInAs', { name }) : t('home.signedIn')}</Text>
        <Text variant="body" tone="secondary">
          {t('home.body')}
        </Text>
      </View>
      <Button
        variant="soft"
        label={t('home.signOut')}
        loading={signOut.isPending}
        onPress={() => signOut.mutate()}
      />
    </Screen>
  );
}
