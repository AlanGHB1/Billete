import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cx } from './cx';

export interface SkeletonProps {
  /** Tamaño y forma: `h-6 w-32`, `h-14 w-14 rounded-tile`… Por defecto, una línea de texto. */
  className?: string;
}

/**
 * Bloque gris que ocupa el sitio de algo que todavía carga (CLAUDE.md §4: «cargando (skeleton)»).
 * Es decorativo y no lleva texto: por eso sí puede tener alto fijo. El lector de pantalla oye
 * «Cargando…» del contenedor (`SkeletonGroup`), no cada bloque.
 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cx('h-4 w-full rounded-full bg-fill', className)}
    />
  );
}

export interface SkeletonGroupProps {
  /** Lo que oye el lector de pantalla mientras carga: «Cargando trabajos…». */
  label: string;
  children: ReactNode;
  className?: string;
}

/** Agrupa varios `Skeleton` y los anuncia como una sola cosa que está cargando. */
export function SkeletonGroup({ label, children, className }: SkeletonGroupProps) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      className={cx('gap-3', className)}
    >
      {children}
    </View>
  );
}
