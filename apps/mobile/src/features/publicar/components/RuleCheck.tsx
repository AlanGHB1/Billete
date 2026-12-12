import { Pressable, View } from 'react-native';
import { Check, cx, Text } from '../../../ui';

/**
 * Una regla del trabajo que la persona confirma en S4a (no es una revisión automática). Si falta
 * marcarla al enviar (S4a·!!), la casilla y el texto salen en rojo con cómo arreglarlo: el color
 * nunca va solo. Toda la fila se toca (≥ 44 pt).
 */
export function RuleCheck({
  label,
  checked,
  missing,
  hint,
  onToggle,
}: {
  label: string;
  checked: boolean;
  /** Faltaba marcarla al enviar. */
  missing: boolean;
  /** Cómo arreglarlo, debajo del texto, cuando falta. */
  hint: string;
  onToggle: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityHint={missing ? hint : undefined}
      accessibilityState={{ checked }}
      onPress={onToggle}
      className="min-h-11 flex-row items-start gap-3 py-1.5 active:opacity-80"
    >
      <View
        className={cx(
          'mt-0.5 h-6 w-6 items-center justify-center rounded-checkbox border-2',
          checked
            ? 'border-action bg-action'
            : missing
              ? 'border-danger bg-surface'
              : 'border-text-2 bg-surface',
        )}
      >
        {checked ? <Check size={16} color="onAction" /> : null}
      </View>
      <View className="min-w-0 flex-1 gap-1">
        <Text
          variant="body"
          tone={missing ? 'danger' : 'default'}
          className={missing ? 'font-semibold' : undefined}
        >
          {label}
        </Text>
        {missing ? (
          <Text variant="subhead" tone="secondary">
            {hint}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
