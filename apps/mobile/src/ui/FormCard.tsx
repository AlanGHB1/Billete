import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cx } from './cx';
import { PastelGradient } from './PastelGradient';
import { Text } from './Text';

/** Tarjeta pastel que agrupa los campos de un formulario (R2, R2b), como en el mapa. */
export function FormCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={cx('gap-4 overflow-hidden rounded-card-large bg-card-base p-4', className)}>
      <PastelGradient />
      {children}
    </View>
  );
}

/** Línea con «o» en medio: separa el teléfono de Apple / Google. */
export function Divider({ label }: { label?: string }) {
  return (
    <View
      className="flex-row items-center gap-3"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View className="h-px flex-1 bg-separator" />
      {label ? (
        <Text variant="footnote" tone="secondary">
          {label}
        </Text>
      ) : null}
      <View className="h-px flex-1 bg-separator" />
    </View>
  );
}
