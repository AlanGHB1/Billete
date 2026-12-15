import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme';
import { cx } from './cx';
import { inputBoxClass } from './Field';
import { ChevronDown } from './icons';
import { Text } from './Text';

export interface PhoneFieldProps extends Omit<
  TextInputProps,
  'style' | 'className' | 'value' | 'onChangeText'
> {
  /** «Tu teléfono». */
  label: string;
  /** Prefijo del país: «+58». */
  dialCode: string;
  /** Lo que lee el lector de pantalla en el prefijo: «Prefijo +58, cambiar país». */
  dialCodeLabel: string;
  /** Abre la elección del país (R2f). */
  onPressDialCode: () => void;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  className?: string;
}

/** Teléfono: prefijo del país (se toca para cambiarlo) y el número, como en R2 y R2b. */
export function PhoneField({
  label,
  dialCode,
  dialCodeLabel,
  onPressDialCode,
  value,
  onChangeText,
  error,
  className,
  onFocus,
  onBlur,
  ...props
}: PhoneFieldProps) {
  const { palette } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View className={cx('gap-2', className)}>
      <Text variant="subhead" tone="secondary" className="font-semibold">
        {label}
      </Text>
      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={dialCodeLabel}
          onPress={onPressDialCode}
          className="min-h-[54px] flex-row items-center gap-1 rounded-field bg-fill px-4 active:opacity-70"
        >
          <Text variant="body" className="font-semibold">
            {dialCode}
          </Text>
          <ChevronDown size={16} color="text2" />
        </Pressable>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error}
          value={value}
          onChangeText={onChangeText}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          placeholderTextColor={palette.text2}
          className={cx('flex-1', inputBoxClass(focused, Boolean(error)))}
          {...props}
          // Después de {...props}: el borde de foco y el callback de la pantalla funcionan juntos.
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />
      </View>
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
