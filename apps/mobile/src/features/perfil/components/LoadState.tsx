import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { Button, Text } from '../../../ui';

/** Cargando o error con «Reintentar», dentro de una pantalla (CLAUDE.md §4: estados obligatorios). */
export function LoadState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const { t } = useTranslation('perfil');
  const { palette } = useTheme();
  const errorText = useErrorText();

  if (error) {
    return (
      <View className="gap-3 rounded-card bg-danger-soft p-4">
        <Text variant="headline" tone="danger" accessibilityRole="alert">
          {t('loadError')}
        </Text>
        <Text variant="subhead">{errorText(error)}</Text>
        {onRetry ? <Button variant="soft" label={t('retry')} onPress={onRetry} /> : null}
      </View>
    );
  }
  return (
    <View className="items-center py-6">
      <ActivityIndicator color={palette.text2} accessibilityLabel={t('loading')} />
    </View>
  );
}
