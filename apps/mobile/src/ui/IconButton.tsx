import type { ReactNode } from 'react';
import { Pressable, type PressableProps } from 'react-native';
import { cx } from './cx';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  /** Obligatorio: un botón sin texto necesita decir qué hace («Atrás», «Cerrar»). */
  accessibilityLabel: string;
  icon: ReactNode;
  className?: string;
}

/** Botón redondo de 44 pt con un icono: atrás, cerrar, campana (CLAUDE.md §0.8: 44 pt mínimo). */
export function IconButton({ icon, className, ...props }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={4}
      className={cx(
        'h-11 w-11 items-center justify-center rounded-full bg-surface active:opacity-70',
        className,
      )}
      {...props}
    >
      {icon}
    </Pressable>
  );
}
