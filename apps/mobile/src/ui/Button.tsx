import type { Palette } from '@billete/ui-tokens';
import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';
import { useTheme } from '../theme';
import { cx } from './cx';
import { Text, type TextTone } from './Text';

export type ButtonVariant = 'primary' | 'soft' | 'danger' | 'dangerSoft' | 'link';

const CONTAINER_CLASS: Record<ButtonVariant, string> = {
  primary: 'min-h-14 bg-action active:bg-action-pressed',
  soft: 'min-h-14 bg-selected active:opacity-80',
  danger: 'min-h-14 bg-danger active:opacity-80',
  dangerSoft: 'min-h-14 bg-danger-soft active:opacity-80',
  link: 'min-h-11 active:opacity-60',
};

const TEXT_TONE: Record<ButtonVariant, TextTone> = {
  primary: 'onAction',
  soft: 'default',
  danger: 'onDanger',
  dangerSoft: 'danger',
  link: 'link',
};

const SPINNER_COLOR: Record<ButtonVariant, keyof Palette> = {
  primary: 'onAction',
  soft: 'text',
  danger: 'onDanger',
  dangerSoft: 'danger',
  link: 'link',
};

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  /** `primary`: una por pantalla (CLAUDE.md §0.8). `danger`: borrar. `dangerSoft`: la acción destructiva
   * que no es la principal («Cerrar sesión» en S6f, «Borrar mi cuenta» en S6e). */
  variant?: ButtonVariant;
  /** Mientras carga no se puede tocar otra vez (evita retiros o envíos dobles). */
  loading?: boolean;
  className?: string;
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  className,
  accessibilityLabel,
  ...props
}: ButtonProps) {
  const { palette } = useTheme();
  const isDisabled = Boolean(disabled) || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={cx(
        'flex-row items-center justify-center gap-2 rounded-full px-6 py-3',
        CONTAINER_CLASS[variant],
        isDisabled && 'opacity-50',
        className,
      )}
      {...props}
    >
      {loading && <ActivityIndicator color={palette[SPINNER_COLOR[variant]]} />}
      <Text variant="button" tone={TEXT_TONE[variant]} className="text-center">
        {label}
      </Text>
    </Pressable>
  );
}
