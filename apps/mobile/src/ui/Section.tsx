import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from './Text';

/** Título de sección («Tu siguiente paso», «Movimientos») y su contenido, con el espacio del mapa. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-4">
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
