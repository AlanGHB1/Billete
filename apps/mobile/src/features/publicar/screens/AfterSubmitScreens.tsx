import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Bubble, Button, Check, FormCard, Screen, SheetHeader, Text } from '../../../ui';
import { Bell } from '../components/icons';
import { LoadingState } from '../components/StateViews';
import { HeroIcon } from '../components/Tiles';
import { VideoRow } from '../components/VideoRow';
import { useSubmission } from '../queries';
import { publicarRoutes } from '../routes';

type AfterSubmitParams = { campaignId?: string; submissionId?: string };

function useAfterSubmit() {
  const router = useRouter();
  const { campaignId = '', submissionId = '' } = useLocalSearchParams<AfterSubmitParams>();
  /** Vuelve a «Mi trabajo», que ya muestra el video «En revisión». */
  const backToMyWork = () =>
    campaignId
      ? router.dismissTo(publicarRoutes.myWork(campaignId))
      : router.replace(publicarRoutes.home);
  return { router, campaignId, submissionId, backToMyWork };
}

/**
 * S4d · ¿Activamos las notificaciones? Solo después del **primer** video: explica qué avisamos
 * antes de que el teléfono pida permiso. Las dos respuestas llevan a S4e (docs/flujos.md: el mapa
 * no dice a dónde van; propuesta).
 *
 * PROVISIONAL: la app todavía no tiene `expo-notifications`, así que «Sí, activar» no pide el
 * permiso del teléfono ni registra el dispositivo (`PUT /v1/me/devices`). Ver docs/decisiones.md.
 */
export function NotificationsAskScreen() {
  const { t } = useTranslation('publicar');
  const { router, campaignId, submissionId, backToMyWork } = useAfterSubmit();
  const next = () =>
    router.replace({ pathname: publicarRoutes.sent, params: { campaignId, submissionId } });
  const items = [t('notify.accepted'), t('notify.paid'), t('notify.brand')];

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('notify.sheetTitle')} onClose={backToMyWork} />
      <View className="gap-3 pt-2">
        <HeroIcon>
          <Bell size={44} color="onAction" />
        </HeroIcon>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('notify.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('notify.body')}
        </Text>
      </View>
      <FormCard className="gap-3">
        <Text variant="subhead" tone="secondary" className="font-semibold">
          {t('notify.listTitle')}
        </Text>
        {items.map((item) => (
          <View key={item} className="flex-row items-center gap-3">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-action">
              <Check size={16} color="onAction" />
            </View>
            <Text variant="body" className="flex-1">
              {item}
            </Text>
          </View>
        ))}
      </FormCard>
      <Text variant="subhead" tone="secondary" className="text-center">
        {t('notify.note')}
      </Text>
      <View className="gap-2">
        <Button label={t('notify.yes')} onPress={next} />
        <Button variant="link" label={t('notify.notNow')} onPress={next} />
      </View>
    </Screen>
  );
}

/**
 * S4e · ¡Video enviado! Desde el segundo video (el primero pasa antes por S4d). Muestra el video
 * con su estado «En revisión»; «Listo» vuelve a «Mi trabajo» y «Subir otro video» abre S4a.
 */
export function VideoSentScreen() {
  const { t } = useTranslation('publicar');
  const { router, campaignId, submissionId, backToMyWork } = useAfterSubmit();
  const submission = useSubmission(submissionId || undefined);

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('sent.sheetTitle')} onClose={backToMyWork} />
      <View className="gap-3 pt-2">
        <HeroIcon round>
          <Check size={48} color="onAction" />
        </HeroIcon>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {t('sent.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('sent.body')}
        </Text>
      </View>
      {submissionId ? (
        submission.data ? (
          <Bubble>
            <VideoRow video={submission.data} />
          </Bubble>
        ) : submission.isPending ? (
          <LoadingState />
        ) : null
      ) : null}
      <View className="gap-2">
        <Button label={t('sent.done')} onPress={backToMyWork} />
        {campaignId ? (
          <Button
            variant="link"
            label={t('sent.another')}
            onPress={() => router.replace(publicarRoutes.submit(campaignId))}
          />
        ) : null}
      </View>
    </Screen>
  );
}
