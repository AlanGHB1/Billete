import { walletPastelOpacity, walletPastels, type WalletPastel } from '@billete/ui-tokens';
import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme';

// Un pastel en cada esquina, como en el mapa. Se desvanece hacia el centro.
const CORNERS: { pastel: WalletPastel; cx: number; cy: number }[] = [
  { pastel: 'durazno', cx: 0, cy: 0 },
  { pastel: 'azul', cx: 1, cy: 0 },
  { pastel: 'menta', cx: 0, cy: 1 },
  { pastel: 'lila', cx: 1, cy: 1 },
];

/**
 * Degradado pastel de las tarjetas (Billetera, tarjeta de la Bienvenida). Va **solo dentro** de
 * una tarjeta, nunca de fondo de pantalla (CLAUDE.md §5). Ocupa toda la tarjeta y es decorativo:
 * el contenedor necesita `overflow-hidden` y sus esquinas redondeadas.
 */
export function PastelGradient() {
  const { scheme } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    // Medidas explícitas: sin ellas, en la web el SVG mide 300 de ancho y el degradado se corta.
    <Svg
      width="100%"
      height="100%"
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
