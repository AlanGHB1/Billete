import type { Palette } from '@billete/ui-tokens';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme';
import { useCoachMarkActive } from './CoachMark';
import { cx } from './cx';
import { Text } from './Text';

export interface TabBarItem {
  /** Identificador de la pestaña (en la app, el nombre de la ruta: `inicio`). */
  key: string;
  label: string;
  /** Dibuja el icono con el color que le toca (activo o no). */
  icon: (color: keyof Palette) => ReactNode;
}

export interface TabBarProps {
  /** Pestañas de la cápsula principal: Inicio, Trabajos, Mi dinero. */
  items: readonly TabBarItem[];
  /** Pestaña aparte, en su propio círculo a la derecha (Ayuda, como en el mapa). */
  aside?: TabBarItem;
  activeKey?: string;
  onSelect: (key: string) => void;
  /** Alto de la barra de gestos del teléfono, para no quedar debajo. */
  bottomInset?: number;
}

function TabButton({
  item,
  active,
  onSelect,
  className,
}: {
  item: TabBarItem;
  active: boolean;
  onSelect: (key: string) => void;
  className?: string;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      onPress={() => onSelect(item.key)}
      className={cx(
        'min-h-[52px] items-center justify-center gap-0.5 rounded-full px-3 py-1 active:opacity-70',
        active && 'bg-selected',
        className,
      )}
    >
      {item.icon(active ? 'link' : 'text')}
      <Text
        variant="caption"
        tone={active ? 'link' : 'default'}
        className={cx('text-center', active && 'font-semibold')}
        numberOfLines={1}
      >
        {item.label}
      </Text>
    </Pressable>
  );
}

/**
 * Barra de pestañas de abajo (S1, S2, S5): una cápsula con las pestañas principales y, aparte, un
 * círculo con Ayuda. La activa lleva el lila de selección y su texto en negrita: el color no es lo
 * único que la distingue, y el lector de pantalla la anuncia como elegida.
 *
 * No sabe nada de rutas: la app la conecta con las pestañas de Expo Router (`TabsLayout`).
 */
export function TabBar({ items, aside, activeKey, onSelect, bottomInset = 0 }: TabBarProps) {
  const { palette } = useTheme();
  // Con un recorrido en marcha, la barra queda bajo el mismo velo y no se puede tocar.
  const coachMark = useCoachMarkActive();
  return (
    <View
      accessibilityRole="tablist"
      className="flex-row items-center gap-3 bg-bg px-4 pt-2"
      style={{ paddingBottom: Math.max(bottomInset, 8) }}
    >
      <View className="flex-1 flex-row rounded-full border border-separator bg-tab-bar p-1">
        {items.map((item) => (
          <TabButton
            key={item.key}
            item={item}
            active={item.key === activeKey}
            onSelect={onSelect}
            className="flex-1"
          />
        ))}
      </View>
      {aside ? (
        <View className="rounded-full border border-separator bg-tab-bar p-1">
          <TabButton
            item={aside}
            active={aside.key === activeKey}
            onSelect={onSelect}
            className="min-w-[60px]"
          />
        </View>
      ) : null}
      {coachMark ? (
        <View
          testID="tab-bar-scrim"
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]}
          onStartShouldSetResponder={() => true}
          importantForAccessibility="no-hide-descendants"
        />
      ) : null}
    </View>
  );
}
