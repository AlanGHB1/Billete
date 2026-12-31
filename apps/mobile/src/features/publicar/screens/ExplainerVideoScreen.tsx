import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Bubble, Button, Close, Header, IconButton, Screen, Text } from '../../../ui';
import { Play } from '../components/icons';
import { ErrorState, LoadingState } from '../components/StateViews';
import { StepsCard } from '../components/StepsCard';
import { formatDuration } from '../format';
import { useMyWork } from '../queries';
import { publicarRoutes } from '../routes';

/**
 * S4f · Video: cómo hacer tu video. La app no tiene reproductor (no hace falta instalar uno para
 * Expo Go): «Ver el video» abre el enlace en el navegador o en la app donde está publicado. Sin
 * subtítulos ni velocidad propios. Si el trabajo no tiene video (`explainerVideo: null`, como en
 * el seed), estado vacío con los pasos.
 */
export function ExplainerVideoScreen() {
  const { t } = useTranslation('publicar');
  const { t: tCommon } = useTranslation('common');
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaignId = String(id ?? '');
  const work = useMyWork(campaignId);
  const [openFailed, setOpenFailed] = useState(false);
  const close = () =>
    router.canGoBack() ? router.back() : router.replace(publicarRoutes.myWork(campaignId));

  const open = async (url: string) => {
    setOpenFailed(false);
    try {
      await Linking.openURL(url);
    } catch {
      setOpenFailed(true);
    }
  };

  // Si ya hay algo cargado se enseña aunque falle una recarga (X3: «ves lo último que cargamos»).
  if (work.data === undefined) {
    return (
      <Screen sheet>
        <Header onClose={close} />
        {!work.isError ? (
          <LoadingState />
        ) : (
          <ErrorState error={work.error} onRetry={() => void work.refetch()} />
        )}
      </Screen>
    );
  }

  const video = work.data.explainerVideo;
  return (
    <Screen sheet className="gap-6">
      <View className="flex-row items-center gap-3">
        <Text variant="headline" accessibilityRole="header" className="flex-1">
          {t('explainer.title', { job: work.data.job.title })}
        </Text>
        <IconButton
          accessibilityLabel={tCommon('actions.close')}
          icon={<Close size={20} color="text2" />}
          onPress={close}
          className="bg-fill"
        />
      </View>

      {video ? (
        <>
          <Bubble padded className="items-center gap-4 bg-action py-10">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-surface">
              <Play size={36} color="text" fill="text" />
            </View>
            <Text variant="title3" tone="onAction" className="text-center">
              {video.title}
            </Text>
            {video.durationSeconds != null ? (
              <Text variant="subhead" tone="onAction">
                {formatDuration(t, video.durationSeconds)}
              </Text>
            ) : null}
          </Bubble>
          <Text variant="subhead" tone="secondary">
            {t('explainer.openNote')}
          </Text>
          {openFailed ? (
            <Text variant="subhead" tone="danger" accessibilityRole="alert">
              {t('explainer.openError')}
            </Text>
          ) : null}
          <Button
            label={t('explainer.open')}
            accessibilityLabel={t('explainer.openA11y', { title: video.title })}
            onPress={() => void open(video.url)}
          />
        </>
      ) : (
        <>
          <View className="gap-2">
            <Text variant="title2">{t('explainer.emptyTitle')}</Text>
            <Text variant="body" tone="secondary">
              {t('explainer.emptyBody')}
            </Text>
          </View>
          <StepsCard steps={work.data.steps} />
          <Button variant="soft" label={t('explainer.back')} onPress={close} />
        </>
      )}
    </Screen>
  );
}
