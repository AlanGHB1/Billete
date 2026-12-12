import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { cx } from './cx';
import { WifiOff } from './icons';
import { Text } from './Text';

export interface OfflineBannerProps {
  /** «Reintentar»: vuelve a pedir los datos de la pantalla. */
  onRetry?: () => void;
  className?: string;
}

/**
 * X3 · Aviso sin conexión: franja arriba de la pantalla, que **sigue visible** debajo
 * («Sin conexión · ves lo último que cargamos»). Contrasta con el fondo en los dos modos
 * (color del texto de fondo, color del fondo de texto). `Screen` la muestra sola cuando el
 * teléfono pierde la conexión.
 */
export function OfflineBanner({ onRetry, className }: OfflineBannerProps) {
  const { t } = useTranslation('common');
  return (
    <View
      className={cx('flex-row items-center gap-3 rounded-card bg-text py-2 pl-4 pr-2', className)}
    >
      <WifiOff size={22} color="bg" />
      <Text
        variant="subhead"
        tone="inverse"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="min-w-0 flex-1 py-1"
      >
        {t('offline.banner')}
      </Text>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('offline.retry')}
          onPress={onRetry}
          className="min-h-11 justify-center rounded-full px-3 active:opacity-60"
        >
          <Text variant="headline" tone="inverse">
            {t('offline.retry')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
