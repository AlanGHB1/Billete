import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { cx } from './cx';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  /** Obligatorio: un botón sin texto necesita decir qué hace («Atrás», «Cerrar»). */
  accessibilityLabel: string;
  icon: ReactNode;
  className?: string;
}

/** Hay un fondo propio en `className` (`bg-fill`, `bg-action`…). */
const hasBackground = (className: string | undefined) => /(^|\s)bg-/.test(className ?? '');

/**
 * Botón redondo de 44 pt con un icono: atrás, cerrar, campana (CLAUDE.md §0.8: 44 pt mínimo).
 * El fondo es `bg-surface` salvo que `className` traiga otro: con dos clases de fondo a la vez
 * ganaría la que vaya después en la hoja de estilos, no la pedida.
 */
export function IconButton({ icon, className, ...props }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={4}
      className={cx(
        'h-11 w-11 items-center justify-center rounded-full active:opacity-70',
        !hasBackground(className) && 'bg-surface',
        className,
      )}
      {...props}
    >
      {icon}
    </Pressable>
  );
}
