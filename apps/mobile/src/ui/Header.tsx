import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { IconButton } from './IconButton';
import { ArrowLeft, Close } from './icons';
import { Text } from './Text';

export interface HeaderProps {
  /** Muestra el botón «Atrás» (‹) a la izquierda. */
  onBack?: () => void;
  /** Muestra el botón «Cerrar» (✕) a la derecha. */
  onClose?: () => void;
  /** Título corto en el centro. En casi todas las pantallas del mapa va abajo, como título grande. */
  title?: string;
}

/** Barra de arriba de una pantalla: atrás, título y cerrar. Sin fondo propio. */
export function Header({ onBack, onClose, title }: HeaderProps) {
  const { t } = useTranslation('common');
  return (
    <View className="min-h-11 flex-row items-center justify-between gap-2">
      {onBack ? (
        <IconButton accessibilityLabel={t('actions.back')} icon={<ArrowLeft />} onPress={onBack} />
      ) : (
        <View className="w-11" />
      )}
      {title ? (
        <Text variant="headline" accessibilityRole="header" className="flex-1 text-center">
          {title}
        </Text>
      ) : null}
      {onClose ? (
        <IconButton accessibilityLabel={t('actions.close')} icon={<Close />} onPress={onClose} />
      ) : (
        <View className="w-11" />
      )}
    </View>
  );
}
