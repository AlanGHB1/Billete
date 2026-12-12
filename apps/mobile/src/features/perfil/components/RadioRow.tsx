import { Pressable, View } from 'react-native';
import { Check, cx, Text } from '../../../ui';

export interface RadioRowProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  separator?: boolean;
}

/** Opción de una lista donde se elige una sola (Tema). Elegida = ✓ en color de acción. */
export function RadioRow({ title, subtitle, selected, onPress, separator = false }: RadioRowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityHint={subtitle}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={cx(
        'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-fill',
        separator && 'border-b border-separator',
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
      <View
        className={cx(
          'h-6 w-6 items-center justify-center rounded-full border',
          selected ? 'border-action bg-action' : 'border-separator',
        )}
      >
        {selected ? <Check size={14} color="onAction" /> : null}
      </View>
    </Pressable>
  );
}
