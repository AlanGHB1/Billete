import type { Palette } from '@billete/ui-tokens';
import type { ReactNode } from 'react';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

export interface IconProps {
  /** Lado en pt. */
  size?: number;
  /** Color de la paleta (nunca un hex suelto). */
  color?: keyof Palette;
}

/**
 * Iconos SVG de trazo, en una caja de 24 × 24 (CLAUDE.md §5: iconos SVG, sin emojis).
 * Son decorativos: quien los usa pone el texto o el `accessibilityLabel`.
 */
function StrokeIcon({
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

/** «‹» del botón Atrás. */
export function ArrowLeft(props: IconProps) {
  return (
    <StrokeIcon {...props}>{(s) => <Path d="M15 5l-7 7 7 7" stroke={s} {...STROKE} />}</StrokeIcon>
  );
}

/** «✕» del botón Cerrar. */
export function Close(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M6 6l12 12M18 6L6 18" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** «✓» de una casilla marcada o de una opción elegida. */
export function Check(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** «⌄» de un selector que se abre (prefijo del teléfono). */
export function ChevronDown(props: IconProps) {
  return (
    <StrokeIcon {...props}>{(s) => <Path d="M7 10l5 5 5-5" stroke={s} {...STROKE} />}</StrokeIcon>
  );
}

/** Burbuja de chat: el código por WhatsApp. */
export function ChatBubble(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M12 4c4.6 0 8 3 8 7s-3.4 7-8 7c-1 0-2-.1-2.9-.4L5 19l1.1-3.3C4.8 14.4 4 12.8 4 11c0-4 3.4-7 8-7z"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Sobre de mensaje: el código por SMS. */
export function Message(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7zm0 .5l8 5.5 8-5.5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Candado: algo que necesita cuenta (S0b) o un dato protegido. */
export function Lock(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M7 11V8a5 5 0 0110 0v3M6 11h12a1 1 0 011 1v7a1 1 0 01-1 1H6a1 1 0 01-1-1v-7a1 1 0 011-1z"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Lupa: buscar o elegir un trabajo (R3, paso 1). */
export function Search(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Móvil: publicar el video (R3, paso 2). */
export function Smartphone(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M8 3h8a1.5 1.5 0 011.5 1.5v15A1.5 1.5 0 0116 21H8a1.5 1.5 0 01-1.5-1.5v-15A1.5 1.5 0 018 3zM11 17.5h2"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Dólar: cobrar (R3, paso 3). */
export function Dollar(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M12 3v18M16.5 7.5c-.7-1.3-2.3-2-4.5-2-2.6 0-4.3 1.3-4.3 3.1 0 4.4 9 2.4 9 6.8 0 1.9-1.9 3.1-4.7 3.1-2.3 0-4-.8-4.8-2.2"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** «→»: a dónde te llevamos después (S0c, S0d). */
export function ArrowRight(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M5 12h14M13 6l6 6-6 6" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** Nota musical al estilo TikTok: «Con mi TikTok» (R2d). Dibujo propio, no el logo de la marca. */
export function TikTok(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M13 4v10.5a3.5 3.5 0 11-3.5-3.5M13 4c.6 2.6 2.6 4.6 5.5 4.8"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Documento de identidad: «Con mi cédula» (R2d). */
export function IdCard(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4 5.5h16a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1v-11a1 1 0 011-1zM7 10h4M7 14h4M14.5 10h2.5M14.5 14h2.5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Sol: tema claro. */
export function Sun(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Luna: tema oscuro. */
export function Moon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M19.5 14.5A8 8 0 019.5 4.5a8 8 0 1010 10z" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** Círculo mitad lleno: tema automático (como el teléfono). */
export function ThemeAuto(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <>
          <Path d="M12 4a8 8 0 100 16 8 8 0 000-16z" stroke={s} {...STROKE} />
          <Path d="M12 4a8 8 0 010 16z" fill={s} />
        </>
      )}
    </StrokeIcon>
  );
}
