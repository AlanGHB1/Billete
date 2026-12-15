import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { cx } from './cx';
import { Text } from './Text';

export interface OtpInputProps {
  /** Solo dígitos, de 0 a `length`. */
  value: string;
  onChange: (value: string) => void;
  /** «Código que te llegó por mensaje»: va arriba y es lo que oye el lector de pantalla. */
  label: string;
  /** Lo que lee el lector de pantalla con lo escrito: «3 de 6 dígitos». */
  progressLabel: (typed: number, length: number) => string;
  /** 6 por defecto (decisiones.md, 2026-12-07). */
  length?: number;
  error?: string;
  autoFocus?: boolean;
}

/**
 * Código de un solo uso en casillas de 58 pt (R2, R2b). Por debajo hay **un** campo de texto real:
 * se puede pegar el código entero y el teléfono lo puede rellenar solo desde el SMS.
 */
export function OtpInput({
  value,
  onChange,
  label,
  progressLabel,
  length = 6,
  error,
  autoFocus,
}: OtpInputProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const digits = value.split('');

  return (
    <View className="gap-2">
      <Text variant="subhead" tone="secondary" className="font-semibold">
        {label}
      </Text>
      <Pressable
        onPress={() => input.current?.focus()}
        accessible={false}
        className="flex-row gap-2"
      >
        {Array.from({ length }, (_, i) => {
          const active = focused && i === Math.min(digits.length, length - 1);
          return (
            <View
              key={i}
              className={cx(
                'min-h-[58px] flex-1 items-center justify-center rounded-field border bg-surface',
                error ? 'border-danger' : active ? 'border-2 border-action' : 'border-separator',
              )}
            >
              <Text variant="title2">{digits[i] ?? ''}</Text>
            </View>
          );
        })}
        <TextInput
          ref={input}
          value={value}
          // Sin maxLength: al pegar «123 456», el límite nativo cortaría el último dígito. El
          // saneado ya deja solo `length` dígitos.
          onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, length))}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus={autoFocus}
          accessibilityLabel={label}
          accessibilityValue={{ text: progressLabel(digits.length, length) }}
          accessibilityHint={error}
          caretHidden
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Invisible pero tocable: recibe el teclado, el pegado y el autocompletado del SMS.
          className="absolute inset-0 text-transparent opacity-[0.02]"
        />
      </Pressable>
      {error ? (
        <Text variant="footnote" tone="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
