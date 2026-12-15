import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { cx } from './cx';
import { Text } from './Text';

export interface ChannelOption<T extends string> {
  value: T;
  label: string;
  icon: (selected: boolean) => ReactNode;
}

export interface ChannelPickerProps<T extends string> {
  /** «¿Por dónde te mandamos el código?». */
  label: string;
  options: readonly ChannelOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Elegir por dónde llega el código: WhatsApp o SMS, dos botones iguales (decisiones.md,
 * 2026-12-07: es una elección de la persona, no un plan B). Propuesta con el estilo del mapa.
 */
export function ChannelPicker<T extends string>({
  label,
  options,
  value,
  onChange,
}: ChannelPickerProps<T>) {
  return (
    <View className="gap-2">
      <Text variant="subhead" tone="secondary" className="font-semibold">
        {label}
      </Text>
      <View className="flex-row gap-2" accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              className={cx(
                'min-h-[54px] flex-1 flex-row items-center justify-center gap-2 rounded-field border px-3 active:opacity-80',
                selected ? 'border-action bg-action' : 'border-separator bg-surface',
              )}
            >
              {option.icon(selected)}
              <Text
                variant="callout"
                tone={selected ? 'onAction' : 'default'}
                className="font-semibold"
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
