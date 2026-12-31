import type { Notification } from '@billete/shared';
import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import {
  Bell,
  Button,
  Header,
  PastelGradient,
  Screen,
  Section,
  Skeleton,
  SkeletonGroup,
  Text,
} from '../../../ui';
import { NotificationRow } from '../components/NotificationRow';
import { internalDeepLink } from '../format';
import { useMarkNotificationsRead, useNotifications } from '../queries';
import { NOTIFICATION_SETTINGS_HREF, NOTIFICATIONS_BACK_HREF } from '../routes';

/** Tarjeta pastel con las filas de una sección («Nuevos» o «Antes»), como en la captura AV2. */
function NotificationGroup({
  title,
  items,
  now,
  onOpen,
}: {
  title: string;
  items: readonly Notification[];
  now: Date;
  onOpen: (notification: Notification) => void;
}) {
  return (
    <Section title={title}>
      <View className="overflow-hidden rounded-card-large bg-card-base">
        <PastelGradient />
        {items.map((notification, index) => {
          const opens = notification.isNew || internalDeepLink(notification.deepLink) !== null;
          return (
            <NotificationRow
              key={notification.id}
              notification={notification}
              now={now}
              separator={index < items.length - 1}
              onPress={opens ? () => onOpen(notification) : undefined}
            />
          );
        })}
      </View>
    </Section>
  );
}

function LoadingNotifications() {
  const { t } = useTranslation('notifications');
  return (
    <SkeletonGroup label={t('screen.loading')}>
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-24 rounded-card-large" />
      <Skeleton className="h-24 rounded-card-large" />
      <Skeleton className="h-24 rounded-card-large" />
    </SkeletonGroup>
  );
}

function EmptyNotifications() {
  const { t } = useTranslation('notifications');
  return (
    <View className="items-center gap-3 overflow-hidden rounded-card-large bg-card-base px-4 py-6">
      <PastelGradient />
      <View className="h-14 w-14 items-center justify-center rounded-tile bg-surface">
        <Bell color="link" />
      </View>
      <Text variant="title3" accessibilityRole="header" className="text-center font-bold">
        {t('screen.emptyTitle')}
      </Text>
      <Text variant="body" tone="secondary" className="text-center">
        {t('screen.emptyBody')}
      </Text>
    </View>
  );
}

function ErrorNotifications({
  error,
  retrying,
  onRetry,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation('notifications');
  const errorText = useErrorText();
  return (
    <View className="gap-3 rounded-card bg-danger-soft p-4">
      <View accessibilityRole="alert" className="gap-1">
        <Text variant="headline" tone="danger">
          {t('screen.errorTitle')}
        </Text>
        <Text variant="subhead">{errorText(error)}</Text>
      </View>
      <Button variant="soft" label={t('screen.retry')} loading={retrying} onPress={onRetry} />
    </View>
  );
}

/**
 * S8 · Notificaciones (el mapa dice «Avisos», CLAUDE.md §5). «Nuevos» (sin leer, con su punto) y
 * «Antes», como manda la API (`isNew`). «Ajustes» abre Perfil › Notificaciones (S6g).
 *
 * - Tocar una la marca como leída (optimista) y abre su pantalla, solo si el `deepLink` es una ruta
 *   interna de la app; si no, se queda aquí.
 * - Al salir de S8, las que quedaban nuevas se marcan como leídas (`{ all: true }`, como pide la
 *   API): ya se vieron y el punto rojo de la campana se apaga.
 */
export function NotificationsScreen() {
  const { t } = useTranslation('notifications');
  const router = useRouter();
  const notifications = useNotifications();
  const markRead = useMarkNotificationsRead();
  const now = new Date();

  const items = notifications.data?.pages.flatMap((page) => page.items) ?? [];
  const fresh = items.filter((item) => item.isNew);
  const earlier = items.filter((item) => !item.isNew);

  // Al salir: marcar todas. Con refs (al día tras cada dibujo) para hacerlo una sola vez.
  const hasNew = useRef(false);
  const markAll = useRef(markRead.mutate);
  const freshCount = fresh.length;
  useEffect(() => {
    hasNew.current = freshCount > 0;
    markAll.current = markRead.mutate;
  });
  useEffect(
    () => () => {
      if (hasNew.current) markAll.current({ all: true });
    },
    [],
  );

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace(NOTIFICATIONS_BACK_HREF);

  const open = (notification: Notification) => {
    if (notification.isNew) markRead.mutate({ ids: [notification.id] });
    const link = internalDeepLink(notification.deepLink);
    if (link) router.push(link);
  };

  let body;
  if (notifications.isPending) {
    body = <LoadingNotifications />;
  } else if (notifications.isError) {
    body = (
      <ErrorNotifications
        error={notifications.error}
        retrying={notifications.isRefetching}
        onRetry={() => void notifications.refetch()}
      />
    );
  } else if (items.length === 0) {
    body = <EmptyNotifications />;
  } else {
    body = (
      <>
        {fresh.length > 0 ? (
          <NotificationGroup title={t('screen.new')} items={fresh} now={now} onOpen={open} />
        ) : null}
        {earlier.length > 0 ? (
          <NotificationGroup title={t('screen.earlier')} items={earlier} now={now} onOpen={open} />
        ) : null}
        {notifications.isFetchNextPageError ? (
          <Text variant="subhead" tone="danger" accessibilityRole="alert" className="text-center">
            {t('screen.loadMoreError')}
          </Text>
        ) : null}
        {notifications.hasNextPage ? (
          <Button
            variant="soft"
            label={t('screen.more')}
            loading={notifications.isFetchingNextPage}
            onPress={() => void notifications.fetchNextPage()}
          />
        ) : null}
      </>
    );
  }

  return (
    <Screen refreshable>
      <View className="gap-4">
        <Header onBack={goBack} />
        <View className="gap-2">
          <View className="flex-row items-center justify-between gap-3">
            <Text variant="largeTitle" accessibilityRole="header" className="min-w-0 flex-1">
              {t('screen.title')}
            </Text>
            <Button
              variant="link"
              label={t('screen.settings')}
              accessibilityLabel={t('screen.settingsA11y')}
              className="px-0"
              onPress={() => router.push(NOTIFICATION_SETTINGS_HREF)}
            />
          </View>
          <Text variant="body" tone="secondary">
            {t('screen.subtitle')}
          </Text>
        </View>
      </View>
      {body}
    </Screen>
  );
}
