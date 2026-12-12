import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cx, Text } from '../../../ui';
import { Play } from './icons';

/**
 * Icono cuadrado de un trabajo o de un video. El seed no trae imágenes (`imageUrl` y
 * `coverImageUrl` son `null`, sin Storage), así que se muestra la inicial sobre lila.
 */
export function Tile({
  label,
  size = 'md',
  className,
}: {
  label: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const box = { sm: 'h-14 w-11', md: 'h-16 w-16', lg: 'h-20 w-20' }[size];
  return (
    <View
      className={cx('items-center justify-center rounded-tile bg-selected', box, className)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Decorativa y en una caja fija: crece poco con la letra grande para no cortarse. */}
      <Text variant={size === 'sm' ? 'headline' : 'title2'} tone="link" maxFontSizeMultiplier={1.2}>
        {label.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

/** Miniatura de un video en «Tus videos»: el seed no trae portadas. */
export function VideoThumb() {
  return (
    <View
      className="h-16 w-12 items-center justify-center rounded-field bg-selected"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Play size={20} color="link" fill="link" />
    </View>
  );
}

/** Círculo con el número de un paso («1», «2»…). */
export function NumberBadge({ number }: { number: number }) {
  return (
    <View
      className="min-h-8 min-w-8 items-center justify-center rounded-full bg-selected px-2"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Text variant="subhead" tone="link" className="font-semibold">
        {number}
      </Text>
    </View>
  );
}

/** Icono grande arriba de una confirmación (S4c, S4d, S4e, S4·✓). */
export function HeroIcon({ children, round = false }: { children: ReactNode; round?: boolean }) {
  return (
    <View
      className={cx(
        'h-24 w-24 items-center justify-center self-center bg-action',
        round ? 'rounded-full' : 'rounded-card',
      )}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </View>
  );
}
