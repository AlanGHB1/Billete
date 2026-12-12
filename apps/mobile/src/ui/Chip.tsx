import { Pressable, type PressableProps } from 'react-native';
import { cx } from './cx';
import { Text } from './Text';

export interface ChipProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  selected?: boolean;
  className?: string;
}

/**
 * Ficha que se elige: filtros de Trabajos (S2), opciones de un ajuste.
 * Elegida = color de acción, como en el mapa. El estado también se anuncia al lector de pantalla.
 */
export function Chip({
  label,
  selected = false,
  className,
  accessibilityRole = 'button',
  ...props
}: ChipProps) {
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      // Como opción de un grupo (`radio`), el lector de pantalla lee «marcado», no «seleccionado».
      accessibilityState={
        accessibilityRole === 'radio' ? { selected, checked: selected } : { selected }
      }
      className={cx(
        'min-h-11 flex-row items-center justify-center rounded-full px-4 py-2 active:opacity-80',
        selected ? 'bg-action' : 'bg-surface',
        className,
      )}
      {...props}
    >
      <Text variant="callout" tone={selected ? 'onAction' : 'default'}>
        {label}
      </Text>
    </Pressable>
  );
}
