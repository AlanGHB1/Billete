import type { JobDetail } from '@billete/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { isApiError } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import { TOUR_TARGETS, TOURS, tourHref } from '../../../lib/tours';
import { useErrorText } from '../../../lib/useErrorText';
import {
  Bell,
  Button,
  ChevronRight,
  Clock,
  CoachMarkTarget,
  Header,
  Lock,
  Screen,
  Section,
  Skeleton,
  SkeletonGroup,
  Tap,
  Text,
} from '../../../ui';
import { EarningsCalculator } from '../components/EarningsCalculator';
import { PrivateBadge } from '../components/JobCard';
import { JobTile } from '../components/JobTile';
import { RuleList } from '../components/RuleList';
import { formatRate } from '../format';
import { EmptyState, ErrorRetry, Notice } from '../components/StateViews';
import { useJob, useJoinJob, useSlotAlert } from '../queries';

function useNavigation(id: string) {
  const router = useRouter();
  const signedIn = useSession((s) => s.status === 'signedIn');
  const listPath = signedIn ? '/trabajos' : '/mirar';
  return {
    goBack: () => (router.canGoBack() ? router.back() : router.replace(listPath)),
    otherJobs: () => router.replace(listPath),
    myJob: () => router.push(`/trabajo/${id}/mi-trabajo`),
    requestAccess: () => router.push(`/trabajo/${id}/pedir-acceso`),
    askToSignIn: (label: string) =>
      router.push({
        pathname: '/solo-mirando',
        params: { returnTo: `/trabajo/${id}`, returnLabel: label },
      }),
  };
}

/** Texto de error bajo un botón: dice qué pasó, no solo con color. */
function ActionError({ error }: { error: unknown }) {
  const errorText = useErrorText();
  if (!error) return null;
  return (
    <Text variant="footnote" tone="danger" accessibilityRole="alert" className="text-center">
      {errorText(error)}
    </Text>
  );
}

/** Avisos de arriba según el estado: lleno, terminado, privada sin acceso, ya estás dentro. */
function JobNotices({ job }: { job: JobDetail }) {
  const { t } = useTranslation('trabajos');
  const viewer = job.viewer;
  if (viewer?.joined) {
    return <Notice title={t('detail.joinedTitle')} body={t('detail.joinedBody')} />;
  }
  if (job.status === 'ended') {
    return <Notice title={t('detail.ended.title')} body={t('detail.ended.body')} />;
  }
  if (job.visibility === 'private' && viewer && viewer.access !== 'approved') {
    if (viewer.access === 'pending') {
      return (
        <Notice
          icon={<Clock color="pending" />}
          tone="pending"
          title={t('detail.private.pendingTitle')}
          body={t('detail.private.pendingBody')}
        />
      );
    }
    if (viewer.access === 'rejected') {
      return (
        <Notice
          tone="danger"
          title={t('detail.private.rejectedTitle')}
          body={t('detail.private.rejectedBody')}
        />
      );
    }
    return (
      <Notice
        icon={<Lock color="link" />}
        title={t('detail.private.noneTitle')}
        body={t('detail.private.noneBody')}
      />
    );
  }
  if (job.status === 'full') {
    return (
      <Notice
        icon={<Clock color="pending" />}
        tone="pending"
        title={t('detail.full.title')}
        body={t('detail.full.body')}
      />
    );
  }
  return null;
}

/** La acción principal de abajo (una sola por pantalla) y las secundarias. */
function JobActions({ job }: { job: JobDetail }) {
  const { t } = useTranslation('trabajos');
  const nav = useNavigation(job.id);
  const join = useJoinJob(job.id);
  const alert = useSlotAlert(job.id);
  const viewer = job.viewer;
  const otherJobsLink = (
    <Button variant="link" label={t('detail.otherJobs')} onPress={nav.otherJobs} />
  );

  if (!viewer) {
    // Sin sesión: cualquier acción pide crear la cuenta y vuelve aquí.
    return <Button label={t('detail.join')} onPress={() => nav.askToSignIn(job.title)} />;
  }
  if (viewer.joined) return <Button label={t('detail.goToMyJob')} onPress={nav.myJob} />;
  if (job.status === 'ended')
    return <Button label={t('detail.otherJobs')} onPress={nav.otherJobs} />;

  if (job.visibility === 'private' && viewer.access !== 'approved') {
    if (viewer.access === 'pending') return otherJobsLink;
    return (
      <View className="gap-2">
        <Button
          label={
            viewer.access === 'rejected'
              ? t('detail.private.haveCode')
              : t('detail.private.requestAccess')
          }
          onPress={nav.requestAccess}
        />
        {otherJobsLink}
      </View>
    );
  }

  if (job.status === 'full') {
    return (
      <View className="gap-2">
        {viewer.slotAlert ? (
          <>
            <View className="flex-row items-center justify-center gap-2" accessible>
              <Bell size={20} color="link" />
              <Text variant="body" className="shrink text-center">
                {t('detail.full.alertSet')}
              </Text>
            </View>
            <Button
              variant="link"
              label={t('detail.full.alertOff')}
              loading={alert.isPending}
              onPress={() => alert.mutate(false)}
            />
          </>
        ) : (
          <Button
            label={t('detail.full.alertOn')}
            loading={alert.isPending}
            onPress={() => alert.mutate(true)}
          />
        )}
        <ActionError error={alert.error} />
        {otherJobsLink}
      </View>
    );
  }

  return (
    <View className="gap-2">
      <Button
        label={t('detail.join')}
        loading={join.isPending}
        onPress={() => join.mutate(undefined, { onSuccess: nav.myJob })}
      />
      <ActionError error={join.error} />
    </View>
  );
}

/** «Haz el recorrido de este trabajo» (S3): abre «Cómo se hace» (T1–T4) sobre esta pantalla. */
function TourCard({ jobId }: { jobId: string }) {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const title = t('detail.tourTitle');
  const body = t('detail.tourBody', { count: TOURS['como-se-hace'].steps.length });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      onPress={() => router.push(tourHref('como-se-hace', { trabajo: jobId, aqui: true }))}
      className="min-h-20 flex-row items-center gap-4 rounded-card-large bg-card-base p-4 active:opacity-80"
    >
      <View className="h-14 w-14 items-center justify-center rounded-field bg-action">
        <Tap size={28} color="onAction" />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {body}
        </Text>
      </View>
      <ChevronRight />
    </Pressable>
  );
}

function JobDetailBody({ job }: { job: JobDetail }) {
  const { t } = useTranslation('trabajos');
  const content = job.content;
  const rate = t(`payShort.${job.pay.model}`, { amount: formatRate(job.pay.rateCents) });
  const sections: { key: string; title: string; body: ReactNode }[] = [
    { key: 'how', title: t('detail.howTitle'), body: <TourCard jobId={job.id} /> },
    {
      key: 'pay',
      title: t('detail.payTitle'),
      body: (
        <CoachMarkTarget id={TOUR_TARGETS.jobCalculator} params={{ rate }}>
          <EarningsCalculator
            pay={job.pay}
            examples={job.earningExamples}
            viewWindowDays={content?.viewWindowDays}
          />
        </CoachMarkTarget>
      ),
    },
  ];
  if (content && content.rules.length > 0) {
    sections.push({
      key: 'rules',
      title: t('detail.rulesTitle'),
      body: (
        <CoachMarkTarget
          id={TOUR_TARGETS.jobRules}
          params={{ count: String(content.rules.length) }}
        >
          <RuleList rules={content.rules} hashtag={content.requiredHashtag} />
        </CoachMarkTarget>
      ),
    });
  }

  return (
    <>
      <View className="gap-3">
        <JobTile category={job.category} imageUrl={job.imageUrl} />
        {job.visibility === 'private' ? <PrivateBadge /> : null}
        <Text variant="largeTitle" accessibilityRole="header">
          {job.title}
        </Text>
        {content ? (
          <CoachMarkTarget id={TOUR_TARGETS.jobDescription}>
            <Text variant="body" tone="secondary">
              {content.description}
            </Text>
          </CoachMarkTarget>
        ) : null}
      </View>
      <JobNotices job={job} />
      {sections.map((section, index) => (
        <Section
          key={section.key}
          title={t('detail.section', { number: index + 1, title: section.title })}
        >
          {section.body}
        </Section>
      ))}
      <CoachMarkTarget id={TOUR_TARGETS.jobAction}>
        <JobActions job={job} />
      </CoachMarkTarget>
    </>
  );
}

/**
 * S3 · Detalle del trabajo, con sus variantes: S3·lleno («Avísame si se abren lugares»),
 * terminado, privada sin acceso (lleva a S2b) y sin sesión (lleva a S0b y vuelve aquí).
 * «Quiero este trabajo» toma un lugar (`POST …/join`) y abre «Mi trabajo» (S4, fase 4).
 */
export function JobDetailScreen() {
  const { t } = useTranslation('trabajos');
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation(id);
  const job = useJob(id);

  let body: ReactNode;
  if (job.isPending) {
    body = (
      <SkeletonGroup label={t('state.loadingJob')} className="gap-4">
        <Skeleton className="h-[72px] w-[72px] rounded-tile" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton />
        <Skeleton className="h-48 rounded-card-large" />
      </SkeletonGroup>
    );
  } else if (job.isError) {
    body = isApiError(job.error, 'NOT_FOUND') ? (
      <EmptyState
        title={t('detail.notFoundTitle')}
        body={t('detail.notFoundBody')}
        action={<Button variant="link" label={t('detail.otherJobs')} onPress={nav.otherJobs} />}
      />
    ) : (
      <ErrorRetry
        error={job.error}
        retrying={job.isRefetching}
        onRetry={() => void job.refetch()}
      />
    );
  } else if (job.data.locked) {
    body = (
      <>
        <View className="gap-3">
          <JobTile locked />
          <PrivateBadge short />
          <Text variant="largeTitle" accessibilityRole="header">
            {t('locked.title')}
          </Text>
          <Text variant="body" tone="secondary">
            {t('locked.body')}
          </Text>
        </View>
        <Button label={t('locked.cta')} onPress={() => nav.askToSignIn(t('locked.title'))} />
      </>
    );
  } else {
    body = <JobDetailBody job={job.data} />;
  }

  return (
    <Screen refreshable>
      <Header onBack={nav.goBack} />
      {body}
    </Screen>
  );
}
