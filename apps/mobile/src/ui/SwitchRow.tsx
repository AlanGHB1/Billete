import { Pressable, Switch, View } from 'react-native';
import { useTheme } from '../theme';
import { cx } from './cx';
import { Text } from './Text';

export interface SwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Línea debajo (todas menos la última de una burbuja). */
  separator?: boolean;
  disabled?: boolean;
}

/**
 * Fila con interruptor (S6g Notificaciones, S6h «Igual que en mi teléfono»). Se puede tocar la
 * fila entera (44 pt o más) y el lector de pantalla la lee como un solo interruptor con su estado.
 * Encendido = color de acción.
 */
export function SwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  separator = false,
  disabled = false,
}: SwitchRowProps) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      className={cx(
        'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill',
        separator && 'border-b border-separator',
        disabled && 'opacity-50',
      )}
    >
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        {subtitle ? (
          <Text variant="subhead" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch
          accessible={false}
          value={value}
          disabled={disabled}
          onValueChange={onValueChange}
          trackColor={{ false: palette.fill, true: palette.action }}
          ios_backgroundColor={palette.fill}
        />
      </View>
    </Pressable>
  );
}
