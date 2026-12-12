import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { Button, cx, PastelGradient, Text } from '../../../ui';

/** Error al cargar: qué pasó (texto de `errors.json`, nunca el técnico) y «Reintentar». */
export function ErrorRetry({
  error,
  onRetry,
  retrying = false,
}: {
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const { t } = useTranslation('trabajos');
  const errorText = useErrorText();
  return (
    <View className="gap-3 rounded-card bg-danger-soft p-4" accessibilityRole="alert">
      <Text variant="headline" tone="danger">
        {t('state.errorTitle')}
      </Text>
      <Text variant="body">{errorText(error)}</Text>
      <Button variant="soft" label={t('state.retry')} loading={retrying} onPress={onRetry} />
    </View>
  );
}

/** Estado vacío dentro de una tarjeta pastel, como «Todavía no tienes trabajos» (S1·0). */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <View className="items-center gap-3 overflow-hidden rounded-card-large bg-card-base px-4 py-6">
      <PastelGradient />
      {icon ? (
        <View className="h-14 w-14 items-center justify-center rounded-tile bg-surface">
          {icon}
        </View>
      ) : null}
      <Text variant="title3" className="text-center font-bold">
        {title}
      </Text>
      <Text variant="body" tone="secondary" className="text-center">
        {body}
      </Text>
      {action}
    </View>
  );
}

/**
 * Aviso dentro de una pantalla: «Este trabajo se llenó» (ámbar = lleno), «Pediste acceso»…
 * Siempre con título y texto: el color nunca es lo único que informa.
 */
export function Notice({
  icon,
  title,
  body,
  tone = 'neutral',
  children,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  tone?: 'neutral' | 'pending' | 'danger';
  children?: ReactNode;
}) {
  return (
    <View
      className={cx(
        'gap-3 rounded-card border p-4',
        tone === 'pending' && 'border-pending bg-pending-soft',
        tone === 'danger' && 'border-danger bg-danger-soft',
        tone === 'neutral' && 'border-separator bg-surface',
      )}
    >
      <View className="flex-row gap-3">
        {icon}
        <View className="min-w-0 flex-1 gap-1">
          <Text
            variant="headline"
            tone={tone === 'neutral' ? 'default' : tone}
            accessibilityRole="header"
          >
            {title}
          </Text>
          {body ? <Text variant="subhead">{body}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}
