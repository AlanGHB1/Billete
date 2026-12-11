import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cx } from './cx';

export interface ScreenProps {
  children: ReactNode;
  /** Casi todas las pantallas se desplazan: con letra grande, nada debe quedar cortado. */
  scroll?: boolean;
  /**
   * Pantallas que caben enteras (la Bienvenida): el contenido va centrado en vertical y no
   * se puede arrastrar. Solo se desplaza si no cabe (móvil pequeño o letra grande).
   */
  centered?: boolean;
  className?: string;
  /** Dentro de una hoja (`presentation: 'formSheet'`): la hoja ya empieza debajo de la muesca. */
  sheet?: boolean;
}

/** Contenedor de cada pantalla: fondo sólido, márgenes y zonas seguras (muesca, barra de gestos). */
export function Screen({
  children,
  scroll = true,
  centered = false,
  className,
  sheet = false,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const contentClass = cx(
    'gap-8 px-4 pb-10 pt-4',
    centered && 'flex-grow justify-center',
    className,
  );
  const safeArea = {
    paddingTop: sheet ? 8 : insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  return (
    <View className="flex-1 bg-bg" style={safeArea}>
      {scroll ? (
        <ScrollView
          testID="screen-scroll"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          alwaysBounceVertical={!centered}
          overScrollMode={centered ? 'never' : 'auto'}
          contentContainerClassName={contentClass}
          contentContainerStyle={{ paddingBottom: insets.bottom + (centered ? 16 : 40) }}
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
