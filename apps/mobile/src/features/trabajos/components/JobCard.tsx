import type { CampaignCategory, JobSummary } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import {
  Button,
  CoachMarkTarget,
  Lock,
  PastelGradient,
  Text,
  type ButtonVariant,
} from '../../../ui';
import { formatRate } from '../format';
import { CategoryIcon, JobTile } from './JobTile';

/** Ficha de la categoría arriba a la derecha de la tarjeta («Recortar videos»). */
export function CategoryBadge({ category }: { category: CampaignCategory }) {
  const { t } = useTranslation('trabajos');
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full bg-surface px-3 py-1.5">
      <CategoryIcon category={category} size={16} />
      <Text variant="footnote" className="font-semibold">
        {t(`categories.${category}`)}
      </Text>
    </View>
  );
}

/** «Privada · por invitación» (o «Privada»), con candado. */
export function PrivateBadge({ short = false }: { short?: boolean }) {
  const { t } = useTranslation('trabajos');
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full bg-surface px-3 py-1.5">
      <Lock size={14} />
      <Text variant="footnote" className="font-semibold">
        {short ? t('card.privateShort') : t('card.private')}
      </Text>
    </View>
  );
}

/** «Gana $2 por cada 1.000 vistas»: es dinero, va en verde. */
export function PayLine({ pay, short = false }: { pay: JobSummary['pay']; short?: boolean }) {
  const { t } = useTranslation('trabajos');
  const amount = formatRate(pay.rateCents);
  return (
    <Text variant="headline" tone="money">
      {short ? t(`payShort.${pay.model}`, { amount }) : t(`pay.${pay.model}`, { amount })}
    </Text>
  );
}

/** «Termina en 6 días», «Quedan 40 lugares», «Se llenó · sin lugares por ahora»… */
export function useStatusLine() {
  const { t } = useTranslation('trabajos');
  return (job: JobSummary): string => {
    if (job.viewer?.joined) return t('card.joined');
    if (job.status === 'full') return t('card.full');
    if (job.status === 'ended') return t('card.ended');
    if (job.viewer?.access === 'pending') return t('card.accessPending');
    if (job.visibility === 'private') return t('card.slotsLeft', { count: job.slotsLeft });
    return job.daysLeft === 0 ? t('card.endsToday') : t('card.endsIn', { count: job.daysLeft });
  };
}

export interface JobCardAction {
  label: string;
  variant?: ButtonVariant;
  onPress: () => void;
}

/** Tarjeta grande de S2 y S0a: icono, categoría, nombre, cuánto paga, estado y un botón. */
export function JobCard({
  job,
  action,
  coachMarkId,
}: {
  job: JobSummary;
  action: JobCardAction;
  /** Recorridos: el botón de esta tarjeta se puede señalar con este `id`. */
  coachMarkId?: string;
}) {
  const statusLine = useStatusLine();
  return (
    <View className="gap-3 overflow-hidden rounded-card-large bg-card-base p-4">
      <PastelGradient />
      <View className="flex-row flex-wrap items-start justify-between gap-2">
        <JobTile category={job.category} imageUrl={job.imageUrl} />
        <CategoryBadge category={job.category} />
      </View>
      <View className="gap-1">
        {job.visibility === 'private' ? <PrivateBadge /> : null}
        <Text variant="title2" accessibilityRole="header">
          {job.title}
        </Text>
        <PayLine pay={job.pay} />
        <Text variant="subhead" tone="secondary">
          {statusLine(job)}
        </Text>
      </View>
      {coachMarkId ? (
        <CoachMarkTarget id={coachMarkId}>
          <CardButton action={action} title={job.title} />
        </CoachMarkTarget>
      ) : (
        <CardButton action={action} title={job.title} />
      )}
    </View>
  );
}

function CardButton({ action, title }: { action: JobCardAction; title: string }) {
  const { t } = useTranslation('trabajos');
  return (
    <Button
      variant={action.variant ?? 'primary'}
      label={action.label}
      accessibilityLabel={t('card.ctaA11y', { cta: action.label, title })}
      onPress={action.onPress}
    />
  );
}

/** Privada vista sin sesión (S0a): candado, sin marca ni pago, e «Inicia sesión para verla». */
export function LockedJobCard({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation('trabajos');
  return (
    <View className="gap-3 overflow-hidden rounded-card-large bg-card-base p-4">
      <PastelGradient />
      <View className="flex-row flex-wrap items-start justify-between gap-2">
        <JobTile locked />
        <PrivateBadge short />
      </View>
      <View className="gap-1">
        <Text variant="title2" accessibilityRole="header">
          {t('locked.title')}
        </Text>
        <Text variant="body" tone="secondary">
          {t('locked.body')}
        </Text>
      </View>
      <CardButton action={{ label: t('locked.cta'), onPress }} title={t('locked.title')} />
    </View>
  );
}
