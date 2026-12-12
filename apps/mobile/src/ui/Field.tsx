import { forwardRef, useId, useState, type ComponentRef } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useScaledType, useTheme } from '../theme';
import { cx } from './cx';
import { Text } from './Text';

export interface FieldProps extends Omit<TextInputProps, 'style' | 'className'> {
  /** Lo que se pide, arriba del campo: «Tu nombre». También es lo que lee el lector de pantalla. */
  label: string;
  /** Qué está mal y cómo arreglarlo. Pinta el borde en rojo y **siempre** lleva texto. */
  error?: string;
  /** Ayuda corta debajo del campo, cuando no hay error. */
  hint?: string;
  className?: string;
}

/** Clases del cuadro de texto, compartidas con el número de `PhoneField`. */
export function inputBoxClass(focused: boolean, hasError: boolean) {
  return cx(
    'min-h-[54px] rounded-field border bg-surface px-4 py-3 text-body text-text',
    hasError ? 'border-danger' : focused ? 'border-action' : 'border-separator',
  );
}

/** Campo de texto con su etiqueta, como en R2 («Tu nombre»). Alto mínimo 54, crece con la letra. */
export const Field = forwardRef<ComponentRef<typeof TextInput>, FieldProps>(function Field(
  { label, error, hint, className, onFocus, onBlur, ...props },
  ref,
) {
  const { palette } = useTheme();
  // Tamaño de letra elegido solo para Billete (S6h); sin él, crece con el teléfono.
  const scaled = useScaledType('body');
  const [focused, setFocused] = useState(false);
  const labelId = useId();

  return (
    <View className={cx('gap-2', className)}>
      <Text variant="subhead" tone="secondary" className="font-semibold" nativeID={labelId}>
        {label}
      </Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityLabelledBy={labelId}
        accessibilityHint={error ?? hint}
        placeholderTextColor={palette.text2}
        className={inputBoxClass(focused, Boolean(error))}
        style={scaled.style}
        allowFontScaling={scaled.allowFontScaling}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="footnote" tone="secondary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});
