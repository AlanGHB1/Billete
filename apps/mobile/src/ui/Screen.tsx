import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cx } from './cx';

export interface ScreenProps {
  children: ReactNode;
  /** Casi todas las pantallas se desplazan: con letra grande, nada debe quedar cortado. */
  scroll?: boolean;
  className?: string;
}

/** Contenedor de cada pantalla: fondo sólido, márgenes y zonas seguras (muesca, barra de gestos). */
export function Screen({ children, scroll = true, className }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const contentClass = cx('gap-8 px-4 pb-10 pt-4', className);
  const safeArea = {
    paddingTop: insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  return (
    <View className="flex-1 bg-bg" style={safeArea}>
      {scroll ? (
        <ScrollView
          contentContainerClassName={contentClass}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        >
          {children}
        </ScrollView>
      ) : (
        <View className={cx('flex-1', contentClass)} style={{ paddingBottom: insets.bottom }}>
          {children}
        </View>
      )}
    </View>
  );
}
