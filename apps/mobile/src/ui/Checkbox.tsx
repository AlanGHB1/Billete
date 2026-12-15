import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { cx } from './cx';
import { Check } from './icons';
import { Text } from './Text';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /**
   * El texto de la casilla. Puede llevar enlaces (`<Text tone="link" onPress>`) que se tocan aparte:
   * «Acepto los **Términos** y la **Política de privacidad**».
   */
  children: ReactNode;
  /** El texto plano para el lector de pantalla: «Acepto los Términos y la Política de privacidad». */
  accessibilityLabel: string;
  className?: string;
}

/** Casilla de 24 pt con su texto (R2: 18+ y términos). Toda la fila se puede tocar (≥ 44 pt). */
export function Checkbox({
  checked,
  onChange,
  children,
  accessibilityLabel,
  className,
}: CheckboxProps) {
  const toggle = () => onChange(!checked);
  return (
    <View className={cx('min-h-11 flex-row items-center gap-3', className)}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ checked }}
        onPress={toggle}
        hitSlop={10}
        className={cx(
          'h-6 w-6 items-center justify-center rounded-checkbox border-2',
          checked ? 'border-action bg-action' : 'border-text-2 bg-surface',
        )}
      >
        {checked ? <Check size={16} color="onAction" /> : null}
      </Pressable>
      {/* Tocar el texto también marca la casilla, en una zona de 44 pt o más; sus enlaces se
          tocan aparte. El lector de pantalla ya tiene la casilla con su etiqueta. */}
      <Pressable
        onPress={toggle}
        accessible={false}
        className="min-h-11 flex-1 justify-center"
        testID="checkbox-label"
      >
        <Text variant="body">{children}</Text>
      </Pressable>
    </View>
  );
}
