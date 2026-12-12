import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';
import { Bubble, Button, Header, Screen, SwitchRow, Text } from '../../../ui';
import { LoadState } from '../components/LoadState';
import { useNotificationSettings, useUpdateNotificationSettings } from '../queries';
import type { NotificationTopic } from '../types';

const TOPICS: readonly NotificationTopic[] = ['money', 'videos', 'newJobs', 'news'];

/**
 * S6g · Notificaciones (el mapa dice «Avisos», CLAUDE.md §5). Cuatro interruptores que se guardan
 * al tocarlos (optimista: si la API falla, vuelven atrás y se dice por qué).
 *
 * La fila «Notificaciones en tu teléfono» del mapa muestra si el permiso está dado; eso necesita
 * `expo-notifications` (fase 8, S4d), así que por ahora solo abre los ajustes del teléfono.
 */
export function NotificationSettingsScreen() {
  const { t } = useTranslation('perfil');
  const router = useRouter();
  const settings = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  return (
    <Screen className="gap-6">
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <Text variant="largeTitle" accessibilityRole="header">
            {t('notifications.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('notifications.subtitle')}
          </Text>
        </View>
      </View>

      {!settings.data ? (
        <LoadState error={settings.error} onRetry={() => void settings.refetch()} />
      ) : (
        <View className="gap-3">
          <Bubble>
            {TOPICS.map((topic, index) => {
              const current = settings.data;
              return (
                <SwitchRow
                  key={topic}
                  title={t(`notifications.${topic}Title`)}
                  subtitle={t(`notifications.${topic}Body`)}
                  value={current[topic]}
                  onValueChange={(value) => update.mutate({ ...current, [topic]: value })}
                  separator={index < TOPICS.length - 1}
                />
              );
            })}
          </Bubble>
          {update.isError ? (
            <Text variant="subhead" tone="danger" accessibilityRole="alert">
              {t('notifications.saveError')}
            </Text>
          ) : null}
          <Text variant="footnote" tone="secondary" className="px-1">
            {t('notifications.recommend')}
          </Text>
        </View>
      )}

      <Bubble padded className="gap-3">
        <View className="gap-0.5">
          <Text variant="headline">{t('notifications.phoneTitle')}</Text>
          <Text variant="subhead" tone="secondary">
            {t('notifications.phoneBody')}
          </Text>
        </View>
        <Button
          variant="link"
          label={t('notifications.openSettings')}
          className="self-start px-0"
          onPress={() => void Linking.openSettings()}
        />
      </Bubble>
    </Screen>
  );
}
