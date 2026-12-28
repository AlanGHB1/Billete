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
export function StrokeIcon({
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

export const STROKE = {
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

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

/** Persona: Mis datos, avatar sin foto. */
export function Person(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c.8-3.4 3.8-5.5 7.5-5.5s6.7 2.1 7.5 5.5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Eslabón: Mis redes (cuentas conectadas). */
export function LinkIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Campana: notificaciones. */
export function Bell(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15L6 16zM10 20.5a2 2 0 004 0"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** «Aa»: tamaño de letra. */
export function TextSize(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M3 18l5-12 5 12M4.7 14h6.6M14 18l3.5-8 3.5 8M15.2 15.5h4.6"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Hoja con renglones: términos, documentos. */
export function Document(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M7 3h7l4 4v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM14 3v4h4M9 12h6M9 16h6"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Puerta con flecha que sale: cerrar sesión. */
export function SignOut(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M14 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 8l-4 4 4 4M6 12h9"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Papelera: borrar. */
export function Trash(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Wi-Fi tachado: sin conexión. */
/** Triángulo de aviso (X2 «Algo salió mal»). */
export function Warning(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M12 4L2.5 20h19L12 4zM12 10v4.5M12 17.5h.01" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

export function WifiOff(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M3 3l18 18M8.5 16a5 5 0 016.2-.7M5 12.5a10 10 0 013.6-2.2M12.5 8a10 10 0 016.5 4.5M2 9a15 15 0 014-2.6M16.5 5.5A15 15 0 0122 9M12 20h.01"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Imagen: agregar una captura. */
export function ImageIcon(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M5 4.5h14a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5H5A1.5 1.5 0 013.5 18V6A1.5 1.5 0 015 4.5zM3.5 16l5-5 4 4 2.5-2.5 5.5 5.5M15.5 9.5h.01"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Dedo que toca: recorrido guiado. */
export function Tap(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M10 13V5.5a1.5 1.5 0 013 0V11l3.6.7a2 2 0 011.6 2.2l-.6 4.6A2.5 2.5 0 0115.1 21h-3.6a2.5 2.5 0 01-2-1l-3.3-4.4a1.4 1.4 0 012.1-1.8L10 15.5M6.5 6.5a4.5 4.5 0 019.5-1"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Media luna y sol: tema claro u oscuro. */
export function Contrast(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path d="M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zM12 3.5v17" stroke={s} {...STROKE} />
      )}
    </StrokeIcon>
  );
}
