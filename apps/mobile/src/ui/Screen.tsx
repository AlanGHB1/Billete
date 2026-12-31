import { QueryClientContext } from '@tanstack/react-query';
import {
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Platform, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DevNavigator, SHOW_DEV_NAVIGATOR } from '../dev/DevNavigator';
import { useConnection } from '../lib/network';
import { useTheme } from '../theme';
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
  /**
   * Deslizar hacia abajo para recargar (pantallas con datos de la API): vuelve a pedir todo lo que
   * hay en pantalla. Así nadie tiene que cerrar la app para ver si llegó su dinero.
   */
  refreshable?: boolean;
}

/** «Deslizar para recargar»: vuelve a pedir lo que está montado y avisa mientras tanto. */
export function usePullToRefresh() {
  const client = useContext(QueryClientContext);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    if (!client) return;
    setRefreshing(true);
    try {
      await client.refetchQueries({ type: 'active' });
    } finally {
      setRefreshing(false);
    }
  }, [client]);
  return { refreshing, onRefresh };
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
  refreshable = false,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const pull = usePullToRefresh();
  const { offline, retry } = useConnection();
  // La franja X3 va fija arriba: no se va al desplazar una lista larga.
  const banner =
    offlineBanner && offline ? (
      <View className="px-4 pt-2">
        <OfflineBanner onRetry={retry} />
      </View>
    ) : null;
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
        {banner}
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
            refreshControl={
              refreshable ? (
                <RefreshControl
                  refreshing={pull.refreshing}
                  onRefresh={() => void pull.onRefresh()}
                  tintColor={palette.text2}
                  colors={[palette.action]}
                  progressBackgroundColor={palette.surface}
                />
              ) : undefined
            }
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
            {children}
          </ScrollView>
        ) : (
          <View className={cx('flex-1', contentClass)} style={{ paddingBottom: insets.bottom }}>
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
