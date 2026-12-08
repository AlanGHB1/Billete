import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

/** Flecha «›» de las filas que abren algo. Decorativa: el lector de pantalla no la lee. */
export function ChevronRight({ size = 14 }: { size?: number }) {
  const { palette } = useTheme();
  return (
    <Svg
      width={(size * 8) / 14}
      height={size}
      viewBox="0 0 8 14"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d="M1 1l6 6-6 6"
        stroke={palette.text2}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
