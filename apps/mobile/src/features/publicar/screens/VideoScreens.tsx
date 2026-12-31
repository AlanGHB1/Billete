import {
  APPEAL_NOTE_MAX_LENGTH,
  APPEAL_REASONS,
  formatCount,
  type AppealReason,
  type SubmissionDetail,
} from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';
import { isApiError, newIdempotencyKey } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import {
  Bubble,
  Button,
  Check,
  cx,
  FormCard,
  Header,
  MoneyText,
  Screen,
  Search,
  SheetHeader,
  StatusPill,
  Text,
} from '../../../ui';
import { inputBoxClass } from '../../../ui/Field';
import { CloseCircle } from '../components/icons';
import { ErrorState, LoadingState } from '../components/StateViews';
import { HeroIcon, NumberBadge, Tile } from '../components/Tiles';
import { useVideoTitle } from '../components/VideoRow';
import { formatDayMonth, relativeDay, STATUS_TONE } from '../format';
import { useAppealSubmission, useMyWork, useSubmission } from '../queries';
import { publicarRoutes } from '../routes';

const useVideoId = () => String(useLocalSearchParams<{ id: string }>().id ?? '');

// ── S4·✕ Video no aceptado ────────────────────────────────────────────────

/**
 * S4·✕ · Video no aceptado. Desde «Tus videos», al tocar un video «No se aceptó»: el motivo
 * exacto (lo escribió quien revisó) y qué hacer: «Subir otro video» o «No estoy de acuerdo»
 * (solo si `canAppeal`: una vez por video). Si ya pidió otra revisión, lo dice.
 */
export function RejectedVideoScreen() {
  const router = useRouter();
  const id = useVideoId();
  const submission = useSubmission(id);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(publicarRoutes.home));

  return (
    <Screen refreshable>
      <Header onBack={goBack} />
      {submission.data === undefined && !submission.isError ? (
        <LoadingState />
      ) : submission.data === undefined ? (
        <ErrorState error={submission.error} onRetry={() => void submission.refetch()} />
      ) : (
        <RejectedContent video={submission.data} />
      )}
    </Screen>
  );
}

/** «hoy», «ayer» o «6 de diciembre». */
function dayText(iso: string, labels: { today: string; yesterday: string }) {
  const day = relativeDay(iso);
  if (day === 'today') return labels.today.toLowerCase();
  if (day === 'yesterday') return labels.yesterday.toLowerCase();
  return formatDayMonth(iso);
}

function RejectedContent({ video }: { video: SubmissionDetail }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const videoTitle = useVideoTitle();
  const title = videoTitle(video);
  const reason = video.rejectionReason;
  const rejected =
    video.status === 'rejected' || video.status === 'appealed' || video.status === 'rejected_final';

  return (
    <>
      <View className="flex-row items-center gap-4">
        <Tile label={video.campaign.title} size="lg" />
        <View className="min-w-0 flex-1 gap-2">
          <StatusPill label={t(`status.${video.status}`)} tone={STATUS_TONE[video.status]} />
          <Text variant="title1" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="subhead" tone="secondary">
            {t('video.subtitle', {
              job: video.campaign.title,
              date: dayText(video.createdAt, {
                today: t('state.today'),
                yesterday: t('state.yesterday'),
              }),
            })}
          </Text>
        </View>
      </View>

      {rejected && reason ? (
        <FormCard className="flex-row items-start gap-3">
          <CloseCircle size={26} color="danger" />
          <View className="min-w-0 flex-1 gap-1">
            <Text variant="headline">{t(`reason.${reason}.title`)}</Text>
            {video.rejectionNote ? (
              <Text variant="body" tone="secondary">
                {video.rejectionNote}
              </Text>
            ) : null}
          </View>
        </FormCard>
      ) : null}

      {!rejected ? (
        <Bubble padded className="gap-2">
          <Text variant="body">
            {video.views !== null
              ? t('video.views', { views: formatCount(video.views) })
              : t('video.noViews')}
          </Text>
          {video.earnedCents > 0 ? (
            <View className="gap-1">
              <Text variant="subhead" tone="secondary">
                {t('video.earned')}
              </Text>
              <MoneyText cents={video.earnedCents} tone="money" variant="title2" />
            </View>
          ) : null}
        </Bubble>
      ) : video.status === 'appealed' ? (
        <Bubble padded className="gap-1">
          <Text variant="headline">{t('video.appealedTitle')}</Text>
          <Text variant="body" tone="secondary">
            {t('video.appealedBody')}
          </Text>
        </Bubble>
      ) : video.status === 'rejected_final' ? (
        <Bubble padded className="gap-1">
          <Text variant="headline">{t('video.finalTitle')}</Text>
          <Text variant="body" tone="secondary">
            {t('video.finalBody')}
          </Text>
        </Bubble>
      ) : (
        <View className="gap-4">
          <Text variant="title2" accessibilityRole="header">
            {t('video.whatCanIDo')}
          </Text>
          <FormCard className="gap-4">
            <View className="flex-row items-start gap-3">
              <NumberBadge number={1} />
              <Text variant="body" className="flex-1">
                {t(`reason.${reason ?? 'other'}.fix`)}
              </Text>
            </View>
            {video.canAppeal ? (
              <View className="flex-row items-start gap-3">
                <NumberBadge number={2} />
                <Text variant="body" className="flex-1">
                  {t('video.appealStep')}
                </Text>
              </View>
            ) : null}
          </FormCard>
        </View>
      )}

      <View className="gap-3">
        {rejected ? (
          <Button
            label={t('video.uploadAnother')}
            onPress={() => router.push(publicarRoutes.submit(video.campaignId))}
          />
        ) : (
          <Button
            label={t('video.back')}
            onPress={() => router.dismissTo(publicarRoutes.myWork(video.campaignId))}
          />
        )}
        {video.canAppeal ? (
          <Button
            variant="soft"
            label={t('video.disagree')}
            onPress={() => router.push(publicarRoutes.appeal(video.id))}
          />
        ) : null}
      </View>
    </>
  );
}

// ── S4·? Pide otra revisión ───────────────────────────────────────────────

/**
 * S4·? · Pide otra revisión (hoja). Un solo motivo (botones de opción, como en el mapa) y un
 * comentario opcional. Una vez por video. Al pedirla lleva a S4·✓.
 */
export function AppealScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const id = useVideoId();
  const submission = useSubmission(id);
  const videoTitle = useVideoTitle();
  const close = () =>
    router.canGoBack() ? router.back() : router.replace(publicarRoutes.video(id));

  return (
    <Screen sheet className="gap-6">
      <SheetHeader
        title={submission.data ? videoTitle(submission.data) : t('appeal.title')}
        onClose={close}
      />
      {submission.data === undefined && !submission.isError ? (
        <LoadingState />
      ) : submission.data === undefined ? (
        <ErrorState error={submission.error} onRetry={() => void submission.refetch()} />
      ) : submission.data.canAppeal ? (
        <AppealForm video={submission.data} />
      ) : (
        <>
          <Bubble padded>
            <Text variant="body" accessibilityRole="alert">
              {t('appeal.notAllowed')}
            </Text>
          </Bubble>
          <Button variant="soft" label={t('appeal.close')} onPress={close} />
        </>
      )}
    </Screen>
  );
}

function AppealForm({ video }: { video: SubmissionDetail }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const { palette } = useTheme();
  const errorText = useErrorText();
  const work = useMyWork(video.campaignId);
  const appeal = useAppealSubmission(video.id);
  const [reason, setReason] = useState<AppealReason | null>(null);
  const [note, setNote] = useState('');
  const [focused, setFocused] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  const hashtag = work.data?.job.requiredHashtag;
  const reasonLabel = (value: AppealReason) =>
    value === 'has_hashtag'
      ? hashtag
        ? t('appeal.reasons.has_hashtag', { hashtag })
        : t('appeal.hasHashtagGeneric')
      : t(`appeal.reasons.${value}`);

  const changed = () => {
    setIdempotencyKey(newIdempotencyKey());
    appeal.reset();
  };

  const send = () => {
    if (!reason) return;
    const trimmed = note.trim();
    appeal.mutate(
      { input: { reason, ...(trimmed ? { note: trimmed } : {}) }, idempotencyKey },
      { onSuccess: () => router.replace(publicarRoutes.appealSent(video.id)) },
    );
  };

  return (
    <>
      <View className="gap-2">
        <Text variant="title1" accessibilityRole="header">
          {t('appeal.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {t('appeal.body')}
        </Text>
      </View>

      <View
        className="gap-2"
        accessibilityRole="radiogroup"
        accessibilityLabel={t('appeal.question')}
      >
        <Text variant="subhead" tone="secondary" className="font-semibold">
          {t('appeal.question')}
        </Text>
        {APPEAL_REASONS.map((value) => {
          const selected = reason === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={reasonLabel(value)}
              accessibilityState={{ selected, checked: selected }}
              onPress={() => {
                setReason(value);
                changed();
              }}
              className={cx(
                'min-h-14 flex-row items-center gap-3 rounded-field border-2 bg-surface px-4 py-3 active:opacity-80',
                selected ? 'border-action' : 'border-transparent',
              )}
            >
              <Text variant="headline" className="flex-1">
                {reasonLabel(value)}
              </Text>
              <View
                className={cx(
                  'h-7 w-7 items-center justify-center rounded-full border-2',
                  selected ? 'border-action bg-action' : 'border-text-2',
                )}
              >
                {selected ? <Check size={16} color="onAction" /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <FormCard className="gap-2">
        <Text variant="subhead" tone="secondary" className="font-semibold">
          {t('appeal.noteLabel')}
        </Text>
        <TextInput
          value={note}
          onChangeText={(value) => {
            setNote(value);
            changed();
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={t('appeal.noteLabel')}
          placeholder={t('appeal.notePlaceholder')}
          placeholderTextColor={palette.text2}
          multiline
          maxLength={APPEAL_NOTE_MAX_LENGTH}
          className={inputBoxClass(focused, false)}
        />
      </FormCard>

      <View className="gap-3">
        {appeal.error ? (
          <Text variant="subhead" tone="danger" accessibilityRole="alert">
            {isApiError(appeal.error, 'APPEAL_NOT_ALLOWED')
              ? t('appeal.notAllowed')
              : errorText(appeal.error)}
          </Text>
        ) : !reason ? (
          <Text variant="subhead" tone="secondary">
            {t('appeal.chooseReason')}
          </Text>
        ) : null}
        <Button
          label={t('appeal.send')}
          disabled={!reason}
          loading={appeal.isPending}
          onPress={send}
        />
      </View>
    </>
  );
}

// ── S4·✓ Lo revisamos otra vez ────────────────────────────────────────────

/** S4·✓ · Lo revisamos otra vez. Confirmación después de pedir otra revisión. */
export function AppealSentScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const id = useVideoId();
  const submission = useSubmission(id);
  const campaignId = submission.data?.campaignId;
  const back = () =>
    campaignId
      ? router.dismissTo(publicarRoutes.myWork(campaignId))
      : router.replace(publicarRoutes.home);

  return (
    <Screen centered>
      <View className="flex-1 justify-center gap-4">
        <HeroIcon round>
          <Search size={44} color="onAction" />
        </HeroIcon>
        <Text variant="largeTitle" accessibilityRole="header" className="text-center">
          {t('appealSent.title')}
        </Text>
        <Text variant="title3" tone="secondary" className="text-center font-normal">
          {t('appealSent.body')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {t('appealSent.note')}
        </Text>
      </View>
      <Button label={t('appealSent.back')} onPress={back} disabled={submission.isPending} />
    </Screen>
  );
}
