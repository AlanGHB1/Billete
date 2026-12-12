import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { useErrorText } from '../../../lib/useErrorText';
import { useTheme } from '../../../theme';
import { Bubble, Button, Text } from '../../../ui';

/** Cargando: rueda y texto (el lector de pantalla lo anuncia). */
export function LoadingBlock({ label }: { label: string }) {
  const { palette } = useTheme();
  return (
    <View
      className="min-h-40 items-center justify-center gap-3"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
    >
      <ActivityIndicator color={palette.text2} />
      <Text variant="subhead" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

/** Error con qué pasó (texto de `errors.json`) y «Reintentar». */
export function ErrorBlock({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation('dinero');
  const errorText = useErrorText();
  return (
    <Bubble padded className="gap-3 bg-danger-soft">
      <View accessibilityRole="alert" className="gap-1">
        <Text variant="headline" tone="danger">
          {title}
        </Text>
        <Text variant="subhead">{errorText(error)}</Text>
      </View>
      <Button variant="soft" label={t('retry')} onPress={onRetry} />
    </Bubble>
  );
}

/** Error de una acción (guardar, retirar): siempre con texto, no solo color. */
export function InlineError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <View className="rounded-card bg-danger-soft p-4" accessibilityRole="alert">
      <Text variant="subhead" tone="danger" className="font-semibold">
        {message}
      </Text>
    </View>
  );
}
