import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { Bubble, Button, Text } from '../../../ui';

/**
 * Estados de carga y de error de las pantallas de Publicar (CLAUDE.md §4). Cuando existan
 * `Skeleton`, `EmptyState` y X1/X2 en `src/ui`, se cambian por esos.
 */
export function LoadingState({ label }: { label?: string }) {
  const { t } = useTranslation('publicar');
  const { palette } = useTheme();
  const text = label ?? t('state.loading');
  return (
    <View
      className="min-h-32 items-center justify-center gap-3 py-8"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={text}
    >
      <ActivityIndicator color={palette.text2} />
      <Text variant="subhead" tone="secondary">
        {text}
      </Text>
    </View>
  );
}

/** Qué pasó (texto de `errors.json`, nunca el técnico) y «Reintentar». */
export function ErrorState({
  error,
  message,
  onRetry,
}: {
  error: unknown;
  /** Texto propio en vez del del código de error («No pudimos cargar tus videos»). */
  message?: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation('publicar');
  const errorText = useErrorText();
  return (
    <Bubble padded className="items-center gap-4">
      <Text variant="body" className="text-center" accessibilityRole="alert">
        {message ?? errorText(error)}
      </Text>
      <Button variant="soft" label={t('state.retry')} onPress={onRetry} className="self-stretch" />
    </Bubble>
  );
}
