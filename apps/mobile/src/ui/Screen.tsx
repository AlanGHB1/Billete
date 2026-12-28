import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DevNavigator, SHOW_DEV_NAVIGATOR } from '../dev/DevNavigator';
import { useConnection } from '../lib/network';
import { CoachMarkLayer, CoachMarkScope } from './CoachMark';
import { cx } from './cx';
import { OfflineBanner } from './OfflineBanner';

export interface ScreenProps {
  children: ReactNode;
  /** Casi todas las pantallas se desplazan: con letra grande, nada debe quedar cortado. */
  scroll?: boolean;
  /**
   * Portadas que deben verse enteras (la Bienvenida): el contenido mide **al menos** lo que la
   * pantalla y va centrado, con el rebote suave de las demás. Si no cabe, la pantalla avisa con
   * `onOverflowChange` para que encoja lo que pueda; si aun así no cabe (letra muy grande), crece
   * y se desplaza: nunca corta nada (CLAUDE.md §0.8, nada de alturas fijas con texto).
   */
  centered?: boolean;
  /** Con `centered`: cuántos puntos se pasa el contenido del alto visible (0 si cabe). */
  onOverflowChange?: (overflow: number) => void;
  className?: string;
  /**
   * Dentro de una hoja (`presentation: 'modal'`). En iPhone la hoja ya empieza debajo de la muesca;
   * en Android ocupa toda la pantalla y necesita su margen de arriba.
   */
  sheet?: boolean;
  /**
   * Franja «Sin conexión» arriba (X3) cuando el teléfono pierde la conexión. Va en todas las
   * pantallas salvo que se apague (las que ya muestran su propio aviso de conexión).
   */
  offlineBanner?: boolean;
}

/** Contenedor de cada pantalla: fondo sólido, márgenes y zonas seguras (muesca, barra de gestos). */
export function Screen({
  children,
  scroll = true,
  centered = false,
  onOverflowChange,
  className,
  sheet = false,
  offlineBanner = true,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { offline, retry } = useConnection();
  const banner = offlineBanner && offline ? <OfflineBanner onRetry={retry} /> : null;
  // Alto visible de la zona desplazable y alto del contenido (solo en las portadas centradas).
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  // Para que un recorrido pueda desplazar la pantalla hasta lo que señala.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollState = useRef({ offset: 0, viewport: 0, content: 0 });
  const scrollBy = useCallback((dy: number) => {
    const { offset, viewport, content } = scrollState.current;
    const max = Math.max(0, content - viewport);
    scrollRef.current?.scrollTo({ y: Math.min(max, Math.max(0, offset + dy)), animated: true });
  }, []);
  const reportOverflow = (viewport: number, content: number) => {
    if (viewport > 0 && content > 0) onOverflowChange?.(Math.max(0, content - viewport));
  };
  const contentClass = cx('gap-8 px-4 pb-10 pt-4', centered && 'justify-center', className);
  const safeArea = {
    paddingTop: sheet && Platform.OS === 'ios' ? 8 : insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  return (
    <CoachMarkScope>
      <View className="flex-1 bg-bg" style={safeArea}>
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            testID="screen-scroll"
            scrollEventThrottle={32}
            onScroll={(e) => {
              scrollState.current.offset = e.nativeEvent.contentOffset.y;
            }}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            alwaysBounceVertical
            overScrollMode={centered ? 'always' : 'auto'}
            onLayout={(e) => {
              scrollState.current.viewport = e.nativeEvent.layout.height;
              if (centered) {
                setViewportHeight(e.nativeEvent.layout.height);
                reportOverflow(e.nativeEvent.layout.height, contentHeight);
              }
            }}
            onContentSizeChange={(_width, height) => {
              scrollState.current.content = height;
              if (centered) {
                setContentHeight(height);
                reportOverflow(viewportHeight, height);
              }
            }}
            contentContainerClassName={contentClass}
            contentContainerStyle={
              centered
                ? { minHeight: viewportHeight || undefined, paddingBottom: insets.bottom + 16 }
                : { paddingBottom: insets.bottom + 40 }
            }
          >
            {banner}
            {children}
          </ScrollView>
        ) : (
          <View className={cx('flex-1', contentClass)} style={{ paddingBottom: insets.bottom }}>
            {banner}
            {children}
          </View>
        )}
        {/* SOLO DESARROLLO: flecha para recorrer las pantallas en Expo Go. Se quita antes de publicar. */}
        {/* Recorridos: el velo y la burbuja, encima de esta pantalla (también si es una hoja). */}
        <CoachMarkLayer scrollBy={scroll ? scrollBy : undefined} />
        {SHOW_DEV_NAVIGATOR ? <DevNavigator /> : null}
      </View>
    </CoachMarkScope>
  );
}
