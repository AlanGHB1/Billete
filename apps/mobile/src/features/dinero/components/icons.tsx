import type { Palette } from '@billete/ui-tokens';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../../theme';

interface IconProps {
  size?: number;
  color?: keyof Palette;
}

const STROKE = { strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Iconos de trazo de Mi dinero (24 × 24). Decorativos: el texto va al lado. */
function Icon({ size = 22, color = 'text', d }: IconProps & { d: string }) {
  const { palette } = useTheme();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={d} stroke={palette[color]} {...STROKE} />
    </Svg>
  );
}

/** «+» de «Ganaste». */
export const Plus = (props: IconProps) => <Icon {...props} d="M12 5v14M5 12h14" />;

/** «↗» de un retiro. */
export const ArrowUpRight = (props: IconProps) => <Icon {...props} d="M7 17L17 7M9 7h8v8" />;

/** «!» de un retiro devuelto o que falló. */
export const Alert = (props: IconProps) => <Icon {...props} d="M12 6v8M12 18h.01" />;

/** Reloj de «en camino». */
export const Clock = (props: IconProps) => (
  <Icon {...props} d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2" />
);

/** «⇄» de «Aún no hay movimientos». */
export const Swap = (props: IconProps) => <Icon {...props} d="M5 8h13l-3-3M19 16H6l3 3" />;

/** «−» de una comisión o un ajuste. */
export const Minus = (props: IconProps) => <Icon {...props} d="M5 12h14" />;

/** «ⓘ» de una ayuda corta. */
export const Info = (props: IconProps) => (
  <Icon {...props} d="M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01" />
);
