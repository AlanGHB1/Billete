import { formatMoney } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import {
  Bell,
  Bubble,
  Button,
  IconButton,
  ListDoc,
  Screen,
  Section,
  Skeleton,
  SkeletonGroup,
  StatusPill,
  Text,
  WalletCard,
} from '../../../ui';
import { MyJobRow } from '../components/MyJobRow';
import { NextStepCard } from '../components/NextStepCard';
import { ProfileButton } from '../components/ProfileButton';
import { EmptyState, ErrorRetry } from '../components/StateViews';
import { useBalance, useMyJobs, useNextStep } from '../queries';

/**
 * Tarjeta Billetera con el saldo de `GET /v1/me/balance` (fase 6). Mientras carga, un bloque gris
 * en el monto; si no responde, lo dice y deja reintentar. Nunca un monto inventado.
 */
function WalletSection() {
  const { t } = useTranslation('trabajos');
  const { t: tc } = useTranslation('common');
  const errorText = useErrorText();
  const balance = useBalance();
  const data = balance.data;

  return (
    <View
      accessibilityState={{ busy: balance.isPending }}
      accessibilityLabel={balance.isPending ? t('home.wallet.loading') : undefined}
    >
      <WalletCard
        title={t('home.wallet.title')}
        brand={tc('brand')}
        label={t('home.wallet.label')}
        amountCents={data?.available_cents}
      >
        {data ? (
          <>
            {data.this_week_cents > 0 ? (
              <StatusPill
                tone="money"
                label={t('home.wallet.thisWeek', {
                  amount: formatMoney(data.this_week_cents, { sign: 'always' }),
                })}
              />
            ) : null}
            {data.pending_cents > 0 ? (
              <StatusPill
                tone="pending"
                label={t('home.wallet.onTheWay', { amount: formatMoney(data.pending_cents) })}
              />
            ) : null}
            {data.available_cents === 0 && data.pending_cents === 0 ? (
              <StatusPill tone="neutral" label={t('home.wallet.first')} />
            ) : null}
          </>
        ) : balance.isError ? (
          <View className="w-full gap-1" accessibilityRole="alert">
            <Text variant="subhead">{t('home.wallet.error')}</Text>
            <Text variant="footnote" tone="secondary">
              {errorText(balance.error)}
            </Text>
            <Button
              variant="link"
              label={t('state.retry')}
              loading={balance.isRefetching}
              onPress={() => void balance.refetch()}
              className="self-start px-0"
            />
          </View>
        ) : null}
      </WalletCard>
    </View>
  );
}

function NextStepSection() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const nextStep = useNextStep();
  return (
    <Section title={t('home.nextStep.title')}>
      {nextStep.isPending ? (
        <SkeletonGroup label={t('home.nextStep.loading')}>
          <Skeleton className="h-56 rounded-card-large" />
        </SkeletonGroup>
      ) : nextStep.isError ? (
        <ErrorRetry
          error={nextStep.error}
          retrying={nextStep.isRefetching}
          onRetry={() => void nextStep.refetch()}
        />
      ) : (
        <NextStepCard
          nextStep={nextStep.data}
          onChoose={() => router.push('/trabajos')}
          onPublish={(id) => router.push(`/trabajo/${id}/mi-trabajo`)}
        />
      )}
    </Section>
  );
}

function MyJobsSection() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const myJobs = useMyJobs();
  const goToJobs = () => router.push('/trabajos');

  let body;
  if (myJobs.isPending) {
    body = (
      <SkeletonGroup label={t('home.myJobs.loading')}>
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-20 rounded-card" />
      </SkeletonGroup>
    );
  } else if (myJobs.isError) {
    body = (
      <ErrorRetry
        error={myJobs.error}
        retrying={myJobs.isRefetching}
        onRetry={() => void myJobs.refetch()}
      />
    );
  } else if (myJobs.data.items.length === 0) {
    body = (
      <EmptyState
        icon={<ListDoc color="link" />}
        title={t('home.myJobs.emptyTitle')}
        body={t('home.myJobs.emptyBody')}
        action={<Button variant="link" label={t('home.myJobs.emptyCta')} onPress={goToJobs} />}
      />
    );
  } else {
    const items = myJobs.data.items;
    body = (
      <>
        <Bubble>
          {items.map((job, index) => (
            <MyJobRow
              key={job.id}
              job={job}
              separator={index < items.length - 1}
              onPress={() => router.push(`/trabajo/${job.id}/mi-trabajo`)}
            />
          ))}
        </Bubble>
        <Button variant="link" label={t('home.myJobs.more')} onPress={goToJobs} />
      </>
    );
  }

  return <Section title={t('home.myJobs.title')}>{body}</Section>;
}

/**
 * S1 · Inicio (y S1·0, primera vez): campana de Notificaciones, avatar que abre Perfil, tarjeta
 * Billetera, «Tu siguiente paso» y «Tus trabajos». Cada bloque carga por su cuenta, con su
 * esqueleto y su error con reintento, para que uno lento no esconda a los demás.
 */
export function HomeScreen() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  return (
    <Screen>
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="largeTitle" accessibilityRole="header" className="min-w-0 flex-1">
          {t('home.greeting')}
        </Text>
        <IconButton
          accessibilityLabel={t('home.notifications')}
          icon={<Bell />}
          onPress={() => router.push('/notificaciones')}
        />
        <ProfileButton />
      </View>
      <WalletSection />
      <NextStepSection />
      <MyJobsSection />
    </Screen>
  );
}
