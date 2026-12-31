import { formatMoney } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { NOTIFICATIONS_HREF, useUnreadCount } from '../../notificaciones';
import {
  Bell,
  Bubble,
  Button,
  IconButton,
  ListDoc,
  LoadFailureScreen,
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
// El saldo es de Mi dinero: una sola caché, así Inicio se pone al día después de retirar.
import { useBalance } from '../../dinero';
import { useMyJobs, useNextStep } from '../queries';

const WRITE_US_HREF = '/ayuda/escribenos';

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
        amountCents={data?.availableCents}
      >
        {data ? (
          <>
            {data.thisWeekCents > 0 ? (
              <StatusPill
                tone="money"
                label={t('home.wallet.thisWeek', {
                  amount: formatMoney(data.thisWeekCents, { sign: 'always' }),
                })}
              />
            ) : null}
            {data.pendingCents > 0 ? (
              <StatusPill
                tone="pending"
                label={t('home.wallet.onTheWay', { amount: formatMoney(data.pendingCents) })}
              />
            ) : null}
            {data.availableCents === 0 && data.pendingCents === 0 ? (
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
 * Campana de Notificaciones (S8) con el punto rojo si hay alguna sin leer (`unread-count` de la
 * API). El punto es decorativo: el lector de pantalla oye cuántas hay en la etiqueta del botón.
 * Si el contador no carga, la campana sigue funcionando, sin punto.
 */
function NotificationsBell() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  const unread = useUnreadCount().data?.unreadCount ?? 0;
  return (
    <View>
      <IconButton
        accessibilityLabel={
          unread > 0 ? t('home.notificationsUnread', { count: unread }) : t('home.notifications')
        }
        icon={<Bell />}
        onPress={() => router.push(NOTIFICATIONS_HREF)}
      />
      {unread > 0 ? (
        <View
          testID="notifications-dot"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-notification-dot"
        />
      ) : null}
    </View>
  );
}

/**
 * S1 · Inicio (y S1·0, primera vez): campana de Notificaciones, avatar que abre Perfil, tarjeta
 * Billetera, «Tu siguiente paso» y «Tus trabajos». Cada bloque carga por su cuenta, con su
 * esqueleto y su error con reintento, para que uno lento no esconda a los demás.
 */
export function HomeScreen() {
  const { t } = useTranslation('trabajos');
  const router = useRouter();
  // Las mismas consultas que cada bloque (la caché las comparte): si no carga ninguna y no hay
  // nada guardado, no hay nada que enseñar y va X1 o X2 a pantalla completa.
  const balance = useBalance();
  const nextStep = useNextStep();
  const myJobs = useMyJobs();
  const main = [balance, nextStep, myJobs];
  if (main.every((query) => query.isError && query.data === undefined)) {
    return (
      <LoadFailureScreen
        error={balance.error}
        retrying={main.some((query) => query.isRefetching)}
        onRetry={() => main.forEach((query) => void query.refetch())}
        onWriteUs={() => router.push(WRITE_US_HREF)}
      />
    );
  }
  return (
    <Screen refreshable>
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="largeTitle" accessibilityRole="header" className="min-w-0 flex-1">
          {t('home.greeting')}
        </Text>
        <NotificationsBell />
        <ProfileButton />
      </View>
      <WalletSection />
      <NextStepSection />
      <MyJobsSection />
    </Screen>
  );
}
