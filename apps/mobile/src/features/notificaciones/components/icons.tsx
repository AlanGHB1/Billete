import type { Palette } from '@billete/ui-tokens';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../../theme';

interface IconProps {
  size?: number;
  color?: keyof Palette;
}

const STROKE = { strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Iconos de trazo de Notificaciones (24 × 24). Decorativos: el texto va al lado. */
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

/** «+» de «Te pagamos». */
export const Plus = (props: IconProps) => <Icon {...props} d="M12 5v14M5 12h14" />;

/** «!» de un retiro que no llegó. */
export const Alert = (props: IconProps) => <Icon {...props} d="M12 6v8M12 18h.01" />;
