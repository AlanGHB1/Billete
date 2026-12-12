import type { Notification } from '@billete/shared';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { cx, Text } from '../../../ui';
import { knownMethod, knownType, relativeTime, textParams } from '../format';
import { NotificationIcon } from './NotificationIcon';

/** Título, texto y cuándo de una notificación, armados con `type` + `params` de la API. */
function useNotificationText(notification: Notification, now: Date) {
  const { t } = useTranslation('notifications');
  const type = knownType(notification.type);
  const values = textParams(notification.params);
  const method = knownMethod(notification.params.method);
  if (method) values.method = t(`methods.${method}`);

  const title = type ? t(`types.${type}.title`, values) : t('generic.title');
  const body = type ? t(`types.${type}.body`, values) : t('generic.body');

  const when = relativeTime(notification.createdAt, now);
  let time: string;
  switch (when.kind) {
    case 'now':
      time = t('time.now');
      break;
    case 'minutes':
      time = t('time.minutes', { count: when.count });
      break;
    case 'hours':
      time = t('time.hours', { count: when.count });
      break;
    case 'yesterday':
      time = t('time.yesterday');
      break;
    case 'date':
      time = when.label;
      break;
  }
  return { type, title, body, time };
}

/**
 * Una fila de S8: icono del tipo, título, texto, cuándo y el punto de «nueva». Se puede tocar si
 * abre algo o si está sin leer (tocarla la marca como leída); si no, es solo texto.
 */
export function NotificationRow({
  notification,
  now,
  separator,
  onPress,
}: {
  notification: Notification;
  now: Date;
  separator: boolean;
  onPress?: () => void;
}) {
  const { t } = useTranslation('notifications');
  const { type, title, body, time } = useNotificationText(notification, now);
  const label = t(notification.isNew ? 'row.a11yNew' : 'row.a11y', { title, body, time });
  const rowClass = cx(
    'min-h-16 flex-row items-start gap-3 px-4 py-4',
    separator && 'border-b border-separator',
  );

  const content = (
    <>
      <NotificationIcon type={type} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {body}
        </Text>
        <Text variant="footnote" tone="secondary">
          {time}
        </Text>
      </View>
      {notification.isNew ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="mt-2 h-2.5 w-2.5 rounded-full bg-link"
        />
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className={cx(rowClass, 'active:bg-fill')}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View accessible accessibilityLabel={label} className={rowClass}>
      {content}
    </View>
  );
}
