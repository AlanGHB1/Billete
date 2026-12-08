import {
  walletPastelOpacity,
  walletPastels,
  type ColorScheme,
  type WalletPastel,
} from '@billete/ui-tokens';
import { useId, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';
import { MoneyText } from './MoneyText';
import { Text } from './Text';

// Un pastel en cada esquina, como en el mapa. Se desvanece hacia el centro.
const CORNERS: { pastel: WalletPastel; cx: number; cy: number }[] = [
  { pastel: 'durazno', cx: 0, cy: 0 },
  { pastel: 'azul', cx: 1, cy: 0 },
  { pastel: 'menta', cx: 0, cy: 1 },
  { pastel: 'lila', cx: 1, cy: 1 },
];

/** El degradado va **solo dentro** de la tarjeta (CLAUDE.md §5). Decorativo. */
function WalletGradient({ scheme }: { scheme: ColorScheme }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        {CORNERS.map(({ pastel, cx, cy }) => (
          <RadialGradient key={pastel} id={`${id}${pastel}`} cx={cx} cy={cy} r={0.75}>
            <Stop
              offset={0}
              stopColor={walletPastels[pastel]}
              stopOpacity={walletPastelOpacity[scheme][pastel]}
            />
            <Stop offset={1} stopColor={walletPastels[pastel]} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {CORNERS.map(({ pastel }) => (
        <Rect key={pastel} width="100%" height="100%" fill={`url(#${id}${pastel})`} />
      ))}
    </Svg>
  );
}

export interface WalletCardProps {
  title: string;
  /** Marca arriba a la derecha («BILLETE»). Decorativa. */
  brand?: string;
  /** Etiqueta sobre el monto: «Tu dinero». */
  label: string;
  /** Saldo disponible en centavos, tal como lo devuelve la API. */
  amountCents: number;
  /** Debajo del monto: fichas («+$4.20 esta semana», «$10.20 en camino»). */
  children?: ReactNode;
}

/** Tarjeta Billetera de Inicio (S1) y Mi dinero (S5). */
export function WalletCard({ title, brand, label, amountCents, children }: WalletCardProps) {
  const { scheme } = useTheme();
  return (
    <View className="gap-8 overflow-hidden rounded-card bg-card-base p-6">
      <WalletGradient scheme={scheme} />
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text variant="headline">{title}</Text>
        {brand ? (
          <Text
            variant="footnote"
            className="font-bold tracking-widest"
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            {brand}
          </Text>
        ) : null}
      </View>
      <View className="gap-2">
        <View>
          <Text variant="footnote" tone="secondary">
            {label}
          </Text>
          <MoneyText cents={amountCents} variant="display" />
        </View>
        {children ? <View className="flex-row flex-wrap gap-2">{children}</View> : null}
      </View>
    </View>
  );
}
