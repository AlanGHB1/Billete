import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cx } from './cx';

export interface ScreenProps {
  children: ReactNode;
  /** Casi todas las pantallas se desplazan: con letra grande, nada debe quedar cortado. */
  scroll?: boolean;
  /**
   * Portadas que deben verse enteras (la Bienvenida): el contenido mide justo lo que la pantalla
   * y va centrado. Conserva el rebote suave al deslizar, como las demás, pero nunca esconde nada
   * abajo; si falta sitio, encoge lo que la pantalla haya marcado como encogible.
   */
  centered?: boolean;
  className?: string;
  /**
   * Dentro de una hoja (`presentation: 'modal'`). En iPhone la hoja ya empieza debajo de la muesca;
   * en Android ocupa toda la pantalla y necesita su margen de arriba.
   */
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
  // Alto visible de la zona desplazable (solo hace falta en las portadas centradas).
  const [viewportHeight, setViewportHeight] = useState(0);
  const contentClass = cx('gap-8 px-4 pb-10 pt-4', centered && 'justify-center', className);
  const safeArea = {
    paddingTop: sheet && Platform.OS === 'ios' ? 8 : insets.top,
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
          alwaysBounceVertical
          overScrollMode={centered ? 'always' : 'auto'}
          onLayout={centered ? (e) => setViewportHeight(e.nativeEvent.layout.height) : undefined}
          contentContainerClassName={contentClass}
          contentContainerStyle={
            centered
              ? { height: viewportHeight || undefined, paddingBottom: insets.bottom + 16 }
              : { paddingBottom: insets.bottom + 40 }
          }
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
