import { View } from 'react-native';
import { Text } from '../../../ui';

/** Círculo con la inicial del admin del trabajo (S4, S4g). No hay fotos todavía. */
export function AdminAvatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <View
      className={
        small
          ? 'h-8 w-8 items-center justify-center rounded-full bg-action'
          : 'h-12 w-12 items-center justify-center rounded-full bg-action'
      }
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Decorativa y en una caja fija: crece poco con la letra grande para no cortarse. */}
      <Text variant={small ? 'footnote' : 'headline'} tone="onAction" maxFontSizeMultiplier={1.2}>
        {name.trim().charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}
