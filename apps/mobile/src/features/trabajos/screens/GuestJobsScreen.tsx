import type { JobSummary } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Header } from '../../../ui';
import type { JobCardAction } from '../components/JobCard';
import { JobsList, JobsListTitle } from '../components/JobsList';

/**
 * S0a · Trabajos sin cuenta («Solo mirar»). La lista real de la API: las privadas llegan con
 * candado, sin marca ni pago. Tocar cualquiera abre S0b («Solo estás mirando») con `returnTo` al
 * trabajo, para volver a él después de crear la cuenta o entrar (S0c, S0d).
 */
export function GuestJobsScreen() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const askToSignIn = (id: string, label: string) =>
    router.push({
      pathname: '/solo-mirando',
      params: { returnTo: `/trabajo/${id}`, returnLabel: label },
    });

  const actionFor = (job: JobSummary): JobCardAction =>
    job.status === 'active'
      ? { label: t('card.want'), onPress: () => askToSignIn(job.id, job.title) }
      : {
          label: t('card.details'),
          variant: 'soft',
          onPress: () => askToSignIn(job.id, job.title),
        };

  return (
    <JobsList
      header={
        <View className="gap-4">
          <Header onBack={goBack} />
          <JobsListTitle subtitle={t('guest.subtitle')} />
        </View>
      }
      actionFor={actionFor}
      onLockedPress={(id) => askToSignIn(id, t('locked.title'))}
    />
  );
}
