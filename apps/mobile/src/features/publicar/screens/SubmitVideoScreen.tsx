import { parseVideoLink, VIDEO_LINK_MAX_LENGTH, type MyWork } from '@billete/shared';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';
import { ApiError, isApiError, newIdempotencyKey } from '../../../lib/api';
import { TOUR_TARGETS } from '../../../lib/tours';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { Bubble, Button, CoachMarkTarget, FormCard, Screen, SheetHeader, Text } from '../../../ui';
import { inputBoxClass } from '../../../ui/Field';
import { CloseCircle } from '../components/icons';
import { RuleCheck } from '../components/RuleCheck';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useCreateSubmission, useMyWork } from '../queries';
import { publicarRoutes } from '../routes';

/**
 * S4a · Subir mi video (hoja corta). Pega el link y confirma **cada** regla del trabajo; no es una
 * revisión automática.
 * - S4a·!: el link no es de un video de TikTok o Instagram (se revisa aquí con `parseVideoLink`,
 *   el mismo de la API, y también si la API responde `SUBMISSION_LINK_INVALID`).
 * - S4a·!!: faltan reglas. Salen en rojo con cómo arreglarlas y «Enviar» se apaga hasta marcarlas.
 * - Al enviar: el primer video abre S4d («¿Activamos las notificaciones?»); los demás, S4e.
 */
export function SubmitVideoScreen() {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const { campaignId: rawId } = useLocalSearchParams<{ campaignId: string }>();
  const campaignId = String(rawId ?? '');
  const work = useMyWork(campaignId);
  const close = () =>
    router.canGoBack() ? router.back() : router.replace(publicarRoutes.myWork(campaignId));

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('submit.sheetTitle')} onClose={close} />
      {work.data === undefined && !work.isError ? (
        <LoadingState />
      ) : work.data === undefined ? (
        <ErrorState error={work.error} onRetry={() => void work.refetch()} />
      ) : work.data.canSubmit ? (
        <SubmitForm work={work.data} onRulesChanged={() => void work.refetch()} />
      ) : (
        <JobEnded onClose={close} />
      )}
    </Screen>
  );
}

function JobEnded({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('publicar');
  const errorText = useErrorText();
  return (
    <>
      <Bubble padded>
        <Text variant="body" accessibilityRole="alert">
          {errorText(new ApiError('CAMPAIGN_ENDED', 409))}
        </Text>
      </Bubble>
      <Button variant="soft" label={t('explainer.back')} onPress={onClose} />
    </>
  );
}

function SubmitForm({ work, onRulesChanged }: { work: MyWork; onRulesChanged: () => void }) {
  const { t } = useTranslation('publicar');
  const router = useRouter();
  const { palette } = useTheme();
  const errorText = useErrorText();
  const submit = useCreateSubmission();
  const campaignId = work.job.id;

  const [url, setUrl] = useState('');
  const [confirmed, setConfirmed] = useState<ReadonlySet<string>>(new Set());
  const [focused, setFocused] = useState(false);
  /** Ya se miró el link (lo pegó, salió del campo o tocó «Enviar»). */
  const [linkChecked, setLinkChecked] = useState(false);
  /** Tocó «Enviar» al menos una vez: desde ahí se ven las reglas que faltan. */
  const [attempted, setAttempted] = useState(false);
  const [serverLinkInvalid, setServerLinkInvalid] = useState(false);
  const [pasteEmpty, setPasteEmpty] = useState(false);
  // Una clave por intento de la persona: cambia si cambia lo que se manda (CLAUDE.md §4).
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);

  const text = url.trim();
  const link = parseVideoLink(text);
  const linkInvalid = text !== '' && (serverLinkInvalid || (linkChecked && !link));
  const missing = work.rules.filter((rule) => !confirmed.has(rule.id));
  const rulesMissing = attempted && missing.length > 0;
  const canSend = text !== '' && !linkInvalid && !rulesMissing;

  const changed = () => {
    setIdempotencyKey(newIdempotencyKey());
    submit.reset();
  };

  const changeUrl = (value: string) => {
    setUrl(value);
    setServerLinkInvalid(false);
    setPasteEmpty(false);
    changed();
  };

  const paste = async () => {
    const copied = (await Clipboard.getStringAsync()).trim();
    if (!copied) {
      setPasteEmpty(true);
      return;
    }
    changeUrl(copied);
    setLinkChecked(true);
  };

  const toggle = (ruleId: string) => {
    setConfirmed((current) => {
      const next = new Set(current);
      if (next.has(ruleId)) next.delete(ruleId);
      else next.add(ruleId);
      return next;
    });
    changed();
  };

  const send = () => {
    setAttempted(true);
    setLinkChecked(true);
    if (!link || missing.length > 0) return;
    submit.mutate(
      {
        input: {
          campaignId,
          url: text,
          confirmedRuleIds: work.rules.map((rule) => rule.id).filter((id) => confirmed.has(id)),
        },
        idempotencyKey,
      },
      {
        onSuccess: (result) => {
          router.replace({
            pathname: result.isFirstSubmission
              ? publicarRoutes.notificationsAsk
              : publicarRoutes.sent,
            params: { campaignId, submissionId: result.submission.id },
          });
        },
        onError: (error) => {
          if (isApiError(error, 'SUBMISSION_LINK_INVALID')) setServerLinkInvalid(true);
          else if (isApiError(error, 'SUBMISSION_RULES_NOT_CONFIRMED')) onRulesChanged();
          else if (isApiError(error, 'SOCIAL_ACCOUNT_REQUIRED')) {
            router.replace({ pathname: publicarRoutes.connect, params: { campaignId } });
          }
        },
      },
    );
  };

  const handledError =
    isApiError(submit.error, 'SUBMISSION_LINK_INVALID') ||
    isApiError(submit.error, 'SOCIAL_ACCOUNT_REQUIRED');

  return (
    <>
      <View className="gap-2">
        <Text variant="title1" accessibilityRole="header">
          {rulesMissing ? t('submit.missingTitle', { count: missing.length }) : t('submit.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {rulesMissing ? t('submit.missingBody') : t('submit.body')}
        </Text>
      </View>

      <FormCard>
        <View className="flex-row items-stretch gap-2">
          <TextInput
            value={url}
            onChangeText={changeUrl}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              setLinkChecked(true);
            }}
            accessibilityLabel={t('submit.linkLabel')}
            accessibilityHint={linkInvalid ? t('submit.linkErrorTitle') : undefined}
            placeholder={t('submit.linkPlaceholder')}
            placeholderTextColor={palette.text2}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            inputMode="url"
            maxLength={VIDEO_LINK_MAX_LENGTH}
            returnKeyType="done"
            className={`flex-1 ${inputBoxClass(focused, linkInvalid)}`}
          />
          <CoachMarkTarget id={TOUR_TARGETS.submitPaste}>
            <Button
              variant="soft"
              label={t('submit.paste')}
              accessibilityLabel={t('submit.pasteA11y')}
              onPress={() => void paste()}
              className="px-4"
            />
          </CoachMarkTarget>
        </View>
        {linkInvalid ? (
          <View accessible accessibilityRole="alert" className="flex-row items-start gap-2">
            <CloseCircle size={22} color="danger" />
            <View className="min-w-0 flex-1 gap-0.5">
              <Text variant="headline" tone="danger">
                {t('submit.linkErrorTitle')}
              </Text>
              <Text variant="subhead" tone="secondary">
                {t('submit.linkErrorBody')}
              </Text>
            </View>
          </View>
        ) : null}
        {pasteEmpty ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert">
            {t('submit.pasteEmpty')}
          </Text>
        ) : null}

        {work.rules.length > 0 ? (
          <View className="gap-1 border-t border-separator pt-3">
            <Text variant="subhead" tone="secondary" className="font-semibold">
              {t('submit.rulesTitle')}
            </Text>
            {work.rules.map((rule) => (
              <RuleCheck
                key={rule.id}
                label={rule.text}
                checked={confirmed.has(rule.id)}
                missing={rulesMissing && !confirmed.has(rule.id)}
                hint={t('submit.ruleMissingHint')}
                onToggle={() => toggle(rule.id)}
              />
            ))}
          </View>
        ) : null}
      </FormCard>

      {linkInvalid ? (
        <Bubble padded className="gap-1">
          <Text variant="subhead" tone="secondary" className="font-semibold">
            {t('submit.howToCopyTitle')}
          </Text>
          <Text variant="body">
            {t('submit.howToCopyBefore')}
            <Text variant="body" className="font-semibold">
              {t('submit.howToCopyShare')}
            </Text>
            {t('submit.howToCopyMiddle')}
            <Text variant="body" className="font-semibold">
              {t('submit.howToCopyLink')}
            </Text>
            {t('submit.howToCopyAfter')}
          </Text>
        </Bubble>
      ) : null}

      <Text variant="subhead" tone="secondary">
        {rulesMissing ? t('submit.reviewNoteMissing') : t('submit.reviewNote')}
      </Text>

      <View className="gap-3">
        {submit.error && !handledError ? (
          <Text variant="subhead" tone="danger" accessibilityRole="alert">
            {errorText(submit.error)}
          </Text>
        ) : null}
        <CoachMarkTarget
          id={TOUR_TARGETS.submitSend}
          params={work.rules.length > 0 ? { count: String(work.rules.length) } : undefined}
        >
          <Button
            label={t('submit.send')}
            disabled={!canSend}
            loading={submit.isPending}
            onPress={send}
          />
        </CoachMarkTarget>
      </View>
    </>
  );
}
