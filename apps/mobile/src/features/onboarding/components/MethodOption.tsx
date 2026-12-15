import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Check, cx, Text } from '../../../ui';

export interface MethodOptionProps {
  title: string;
  subtitle: string;
  /** Icono ya dibujado sobre su cuadrito de color. */
  icon: ReactNode;
  /** Clase del cuadrito del icono: `bg-text`, `bg-action`… */
  iconTileClassName: string;
  selected: boolean;
  onPress: () => void;
}

/**
 * Una forma de confirmar que eres tú (R2d): cuadrito con icono, título, explicación y un
 * círculo que se marca. Se usa dentro de un grupo `radiogroup`.
 */
export function MethodOption({
  title,
  subtitle,
  icon,
  iconTileClassName,
  selected,
  onPress,
}: MethodOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${subtitle}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className={cx(
        'min-h-[76px] flex-row items-center gap-3 rounded-card border-2 bg-surface px-4 py-3 active:opacity-80',
        selected ? 'border-action' : 'border-transparent',
      )}
    >
      <View
        className={cx('h-12 w-12 items-center justify-center rounded-field', iconTileClassName)}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline">{title}</Text>
        <Text variant="subhead" tone="secondary">
          {subtitle}
        </Text>
      </View>
      <View
        className={cx(
          'h-7 w-7 items-center justify-center rounded-full border-2',
          selected ? 'border-action bg-action' : 'border-separator',
        )}
      >
        {selected ? <Check size={16} color="onAction" /> : null}
      </View>
    </Pressable>
  );
}
