import { Path } from 'react-native-svg';
import { STROKE, StrokeIcon, type IconProps } from './index';

/**
 * Iconos de la navegación y de Trabajos (fase 3), con el mismo trazo que los de `index.tsx`.
 * Decorativos: el texto o el `accessibilityLabel` lo pone quien los usa.
 */

/** Casa: pestaña Inicio. */
export function Home(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1h-4.5v-5.5h-5V20H5a1 1 0 01-1-1v-8.5z"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Cuatro cuadros: pestaña Trabajos y el filtro «Todos». */
export function Grid(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M5 5h5v5H5V5zm9 0h5v5h-5V5zM5 14h5v5H5v-5zm9 0h5v5h-5v-5z"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Billetera: pestaña Mi dinero. */
export function Wallet(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4 7.5A2.5 2.5 0 016.5 5H17a1 1 0 011 1v2M4 7.5V17a2 2 0 002 2h12a2 2 0 002-2v-7a2 2 0 00-2-2H6.5A2.5 2.5 0 014 7.5zM16 13.5h.01"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Campana: Notificaciones (S8). */
export function Bell(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path d="M6 16v-5a6 6 0 1112 0v5l1.5 2h-15L6 16zm4 4a2 2 0 004 0" stroke={s} {...STROKE} />
      )}
    </StrokeIcon>
  );
}

/** Silueta de persona: el avatar sin foto que abre Perfil (S6). */
export function Person(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path d="M12 12a4 4 0 100-8 4 4 0 000 8zm-7.5 8a7.5 7.5 0 0115 0" stroke={s} {...STROKE} />
      )}
    </StrokeIcon>
  );
}

/** Tira de película: categoría «Recortar videos». */
export function Film(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zm3 0v16m8-16v16M4 8h4m-4 8h4m8-8h4m-4 8h4"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Tijeras: categoría «Editar videos». */
export function Scissors(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M6 9a3 3 0 100-6 3 3 0 000 6zm0 12a3 3 0 100-6 3 3 0 000 6zM8.5 7.5L20 19M8.5 16.5L20 5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Corazón: categoría «Página de fans». */
export function Heart(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Cámara de video: categoría «Salir en cámara». */
export function VideoCamera(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M4 7a2 2 0 012-2h8a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V7zm12 3l4-2.5v9L16 14"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}

/** Avión de papel: «¡Pedido enviado!» (S2c). */
export function Send(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** Reloj: «Este trabajo se llenó» (S3·lleno) y «Pediste acceso». */
export function Clock(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => <Path d="M12 21a9 9 0 100-18 9 9 0 000 18zm0-14v5l3 2" stroke={s} {...STROKE} />}
    </StrokeIcon>
  );
}

/** Hoja con líneas: estado vacío de «Tus trabajos». */
export function ListDoc(props: IconProps) {
  return (
    <StrokeIcon {...props}>
      {(s) => (
        <Path
          d="M6 4h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2zm2 6h8m-8 4h5"
          stroke={s}
          {...STROKE}
        />
      )}
    </StrokeIcon>
  );
}
