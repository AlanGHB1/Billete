import type { JobSummary } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { JobCardAction } from '../components/JobCard';
import { JobsList, JobsListTitle } from '../components/JobsList';
import { ProfileButton } from '../components/ProfileButton';

/**
 * S2 · Trabajos (con sesión). Tarjetas grandes con filtros; las privadas dicen «Privada · por
 * invitación» y llevan a «Pedir acceso» (S2b); las llenas, a «Ver detalles» (S3·lleno).
 */
export function JobsScreen() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const openDetail = (id: string) => router.push(`/trabajo/${id}`);

  const actionFor = (job: JobSummary): JobCardAction => {
    if (job.viewer?.joined) {
      return {
        label: t('card.goToMyJob'),
        variant: 'soft',
        onPress: () => router.push(`/trabajo/${job.id}/mi-trabajo`),
      };
    }
    const access = job.viewer?.access;
    if (job.visibility === 'private' && (access === 'none' || access === 'rejected')) {
      return {
        label: t('card.requestAccess'),
        onPress: () => router.push(`/trabajo/${job.id}/pedir-acceso`),
      };
    }
    if (job.status !== 'active' || access === 'pending') {
      return { label: t('card.details'), variant: 'soft', onPress: () => openDetail(job.id) };
    }
    return { label: t('card.want'), onPress: () => openDetail(job.id) };
  };

  return (
    <JobsList
      header={<JobsListTitle subtitle={t('list.subtitle')} trailing={<ProfileButton />} />}
      actionFor={actionFor}
      onLockedPress={openDetail}
    />
  );
}
