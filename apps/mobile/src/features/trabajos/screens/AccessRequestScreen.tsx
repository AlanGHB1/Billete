import {
  accessRequestCreateSchema,
  formatCount,
  type AccessRequestResponse,
  type JobDetail,
  type JobRequirement,
} from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { isApiError } from '../../../lib/api';
import { useErrorText } from '../../../lib/useErrorText';
import {
  Button,
  Check,
  Close,
  cx,
  Field,
  FormCard,
  PastelGradient,
  Screen,
  Send,
  SheetHeader,
  Skeleton,
  SkeletonGroup,
  Text,
} from '../../../ui';
import { PayLine, PrivateBadge } from '../components/JobCard';
import { JobTile } from '../components/JobTile';
import { ErrorRetry } from '../components/StateViews';
import { useJob, useRequestAccess } from '../queries';

function RequirementRow({ requirement }: { requirement: JobRequirement }) {
  const { t } = useTranslation('trabajos');
  const label =
    requirement.kind === 'min_followers'
      ? t('access.minFollowers', { count: formatCount(requirement.minFollowers) })
      : t('access.socialConnected');
  const state =
    requirement.met === true
      ? t('access.reqMet')
      : requirement.met === false
        ? t('access.reqNotMet')
        : undefined;
  return (
    <View
      accessible
      accessibilityLabel={state ? `${label}: ${state}` : label}
      className="flex-row items-center gap-3"
    >
      <View
        className={cx(
          'h-8 w-8 items-center justify-center rounded-full',
          requirement.met === true && 'bg-action',
          requirement.met === false && 'bg-danger-soft',
          requirement.met === null && 'bg-fill',
        )}
      >
        {requirement.met === true ? <Check size={18} color="onAction" /> : null}
        {requirement.met === false ? <Close size={18} color="danger" /> : null}
      </View>
      <View className="min-w-0 flex-1">
        <Text variant="body">{label}</Text>
        {requirement.met === false ? (
          <Text variant="footnote" tone="danger">
            {state}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Cabecera de la hoja: icono, «Privada», nombre y cuánto paga. */
function JobSummaryCard({ job }: { job: JobDetail }) {
  return (
    <View className="flex-row items-center gap-3 overflow-hidden rounded-card bg-card-base p-4">
      <PastelGradient />
      <JobTile category={job.category} imageUrl={job.imageUrl} size="medium" />
      <View className="min-w-0 flex-1 gap-1">
        <PrivateBadge short />
        <Text variant="headline">{job.title}</Text>
        <PayLine pay={job.pay} />
      </View>
    </View>
  );
}

/** S2c (y su variante con código válido): pantalla de confirmación dentro de la hoja. */
function Done({
  job,
  result,
  onOtherJobs,
  onOpenJob,
}: {
  job: JobDetail;
  result: AccessRequestResponse['status'];
  onOtherJobs: () => void;
  onOpenJob: () => void;
}) {
  const { t } = useTranslation('trabajos');
  const approved = result === 'approved';
  return (
    <View className="flex-1 justify-between gap-8">
      <View className="items-center gap-4 pt-12">
        <View className="h-24 w-24 items-center justify-center rounded-full bg-action">
          {approved ? <Check size={44} color="onAction" /> : <Send size={40} color="onAction" />}
        </View>
        <Text variant="title1" accessibilityRole="header" className="text-center">
          {approved ? t('access.approved.title') : t('access.sent.title')}
        </Text>
        <Text variant="body" tone="secondary" className="text-center">
          {approved
            ? t('access.approved.body', { title: job.title })
            : t('access.sent.body', { brand: job.brandName })}
        </Text>
        {approved ? null : (
          <Text variant="subhead" tone="secondary" className="text-center">
            {t('access.sent.note')}
          </Text>
        )}
      </View>
      {approved ? (
        <Button label={t('access.approved.cta')} onPress={onOpenJob} />
      ) : (
        <Button label={t('access.sent.cta')} onPress={onOtherJobs} />
      )}
    </View>
  );
}

function AccessForm({
  job,
  onDone,
}: {
  job: JobDetail;
  onDone: (status: AccessRequestResponse['status']) => void;
}) {
  const { t } = useTranslation('trabajos');
  const errorText = useErrorText();
  const request = useRequestAccess(job.id);
  const [code, setCode] = useState('');
  const [formatError, setFormatError] = useState(false);
  const requirements = job.requirements;
  const allMet = requirements.length > 0 && requirements.every((r) => r.met === true);
  const rejected = job.viewer?.access === 'rejected';

  const submit = () => {
    const parsed = accessRequestCreateSchema.safeParse({ inviteCode: code.trim() || undefined });
    if (!parsed.success) {
      setFormatError(true);
      return;
    }
    setFormatError(false);
    request.mutate(parsed.data, { onSuccess: (response) => onDone(response.status) });
  };

  const codeError = formatError
    ? t('access.codeFormat')
    : isApiError(request.error, 'INVITE_CODE_INVALID')
      ? errorText(request.error)
      : undefined;
  const otherError =
    request.error && !isApiError(request.error, 'INVITE_CODE_INVALID')
      ? errorText(request.error)
      : undefined;

  return (
    <>
      <JobSummaryCard job={job} />
      <View className="gap-2">
        <Text variant="largeTitle" accessibilityRole="header">
          {t('access.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {rejected ? t('access.rejectedNote') : t('access.body')}
        </Text>
      </View>
      {requirements.length > 0 ? (
        <FormCard>
          <Text variant="subhead" tone="secondary" className="font-semibold">
            {allMet ? t('access.requirementsMet') : t('access.requirements')}
          </Text>
          {requirements.map((requirement) => (
            <RequirementRow key={requirement.kind} requirement={requirement} />
          ))}
        </FormCard>
      ) : null}
      <FormCard>
        <Field
          label={t('access.codeLabel')}
          placeholder={t('access.codePlaceholder')}
          value={code}
          onChangeText={(value) => {
            setCode(value);
            setFormatError(false);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={submit}
          hint={t('access.codeHint')}
          error={codeError}
        />
      </FormCard>
      <View className="gap-2">
        <Button label={t('access.submit')} loading={request.isPending} onPress={submit} />
        {otherError ? (
          <Text variant="footnote" tone="danger" accessibilityRole="alert" className="text-center">
            {otherError}
          </Text>
        ) : null}
      </View>
    </>
  );
}

/**
 * S2b · Pedir acceso a una campaña privada (hoja) y S2c · ¡Pedido enviado!. Muestra lo que pide
 * la marca (con `met`) y un código de invitación opcional: con un código válido se entra al
 * momento; sin código queda pendiente hasta que la marca decida.
 */
export function AccessRequestScreen() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const job = useJob(id);
  const [done, setDone] = useState<AccessRequestResponse['status'] | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace(`/trabajo/${id}`));

  let body: ReactNode;
  if (job.isPending) {
    body = (
      <SkeletonGroup label={t('state.loadingJob')} className="gap-4">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-9 w-1/2" />
        <Skeleton className="h-32 rounded-card-large" />
      </SkeletonGroup>
    );
  } else if (job.isError || job.data.locked) {
    body = (
      <ErrorRetry
        error={job.error}
        retrying={job.isRefetching}
        onRetry={() => void job.refetch()}
      />
    );
  } else if (done) {
    body = (
      <Done
        job={job.data}
        result={done}
        // dismissTo: vuelve a la pantalla de debajo si ya es esa (sin copias); si no, la abre.
        onOtherJobs={() => router.dismissTo('/trabajos')}
        onOpenJob={() => router.dismissTo(`/trabajo/${id}`)}
      />
    );
  } else {
    body = <AccessForm job={job.data} onDone={setDone} />;
  }

  return (
    <Screen sheet className="gap-6">
      <SheetHeader title={t('access.sheetTitle')} onClose={close} />
      {body}
    </Screen>
  );
}
