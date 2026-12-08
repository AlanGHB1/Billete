import { View, type ViewProps } from 'react-native';
import { cx } from './cx';

export interface BubbleProps extends ViewProps {
  /** Relleno interno de 16. Sin relleno para listas de filas (`ListRow` trae el suyo). */
  padded?: boolean;
}

/** Burbuja: el contenedor blanco (o gris en oscuro) de listas y bloques. */
export function Bubble({ padded = false, className, ...props }: BubbleProps) {
  return (
    <View
      className={cx('overflow-hidden rounded-card bg-surface', padded && 'p-4', className)}
      {...props}
    />
  );
}
