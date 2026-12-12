import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cx } from '../../../ui';

/**
 * Ficha cuadrada con el icono de cada opción de Perfil. El mapa usa un color distinto por opción
 * (azul, verde, morado… del diseño antiguo); con Luma van todas en lila de selección, y en rojo
 * suave solo «Cerrar sesión» (rojo = acciones destructivas, CLAUDE.md §5).
 */
export function OptionIcon({
  children,
  danger = false,
}: {
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <View
      className={cx(
        'h-11 w-11 items-center justify-center rounded-field',
        danger ? 'bg-danger-soft' : 'bg-selected',
      )}
    >
      {children}
    </View>
  );
}
