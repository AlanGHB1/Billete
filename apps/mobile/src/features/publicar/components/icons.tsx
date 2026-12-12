import type { Palette } from '@billete/ui-tokens';
import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { IconProps } from '../../../ui';
import { useTheme } from '../../../theme';

/**
 * Iconos de Publicar que todavía no están en `src/ui/icons` (mismo trazo, caja de 24 × 24).
 * Son decorativos: quien los usa pone el texto o el `accessibilityLabel`. Si otra funcionalidad
 * los necesita, se mueven a `src/ui/icons`.
 */
function Icon({
  size = 24,
  color = 'text',
  children,
}: IconProps & { children: (stroke: string) => ReactNode }) {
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
      {children(palette[color])}
    </Svg>
  );
}

const STROKE = { strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Campana: notificaciones (S4d). */
export function Bell(props: IconProps) {
  return (
    <Icon {...props}>
      {(s) => (
        <Path
          d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 004 0"
          stroke={s}
          {...STROKE}
        />
      )}
    </Icon>
  );
}

/** «▶»: ver el video (S4, S4f). */
export function Play(props: IconProps & { fill?: keyof Palette }) {
  const { palette } = useTheme();
  return (
    <Icon {...props}>
      {(s) => (
        <Path
          d="M8 5.5v13l10.5-6.5L8 5.5z"
          stroke={s}
          fill={palette[props.fill ?? 'text']}
          {...STROKE}
        />
      )}
    </Icon>
  );
}

/** «+»: subir un video. */
export function Plus(props: IconProps) {
  return <Icon {...props}>{(s) => <Path d="M12 5v14M5 12h14" stroke={s} {...STROKE} />}</Icon>;
}

/** Ojo: «Solo vemos cuántas vistas tiene cada video» (S4b). */
export function Eye(props: IconProps) {
  return (
    <Icon {...props}>
      {(s) => (
        <>
          <Path
            d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"
            stroke={s}
            {...STROKE}
          />
          <Circle cx={12} cy={12} r={2.8} stroke={s} {...STROKE} />
        </>
      )}
    </Icon>
  );
}

/** Cámara al estilo Instagram. Dibujo propio, no el logo de la marca. */
export function Instagram(props: IconProps) {
  return (
    <Icon {...props}>
      {(s) => (
        <>
          <Rect x={4} y={4} width={16} height={16} rx={5} stroke={s} {...STROKE} />
          <Circle cx={12} cy={12} r={3.6} stroke={s} {...STROKE} />
          <Path d="M16.8 7.2h.01" stroke={s} {...STROKE} />
        </>
      )}
    </Icon>
  );
}

/** «↑»: enviar el mensaje del chat (S4g). */
export function ArrowUp(props: IconProps) {
  return <Icon {...props}>{(s) => <Path d="M12 19V5M6 11l6-6 6 6" stroke={s} {...STROKE} />}</Icon>;
}

/** «✕» dentro de un círculo: error (S4a·!, S4·✕). */
export function CloseCircle(props: IconProps) {
  return (
    <Icon {...props}>
      {(s) => (
        <>
          <Circle cx={12} cy={12} r={9} stroke={s} {...STROKE} />
          <Path d="M9 9l6 6M15 9l-6 6" stroke={s} {...STROKE} />
        </>
      )}
    </Icon>
  );
}
