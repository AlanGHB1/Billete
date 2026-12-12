import { Text as NativeText, View } from 'react-native';
import { cx } from './cx';
import { Person } from './icons';

export interface AvatarProps {
  /** Nombre de la persona: se muestran sus iniciales. Sin nombre, la silueta. */
  name?: string | null;
  /** Lado en pt. 44 en las barras (Inicio, Ayuda), 88 en Perfil. */
  size?: number;
  className?: string;
}

/** «María José González» → «MG». Solo letras; como mucho dos (la primera y la última palabra). */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean);
  const first = words[0]?.[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? '') : '';
  return (first + last).toLocaleUpperCase('es');
}

/**
 * Foto de la persona. Mientras no se pueden subir fotos, muestra sus iniciales en un círculo lila
 * (`selected` con texto `link`, AA en claro y oscuro). Es decorativo: quien lo usa dice qué es
 * (p. ej. el botón «Tu perfil»).
 *
 * Las iniciales no crecen con el tamaño de letra: el círculo mide siempre lo mismo y el nombre
 * completo ya está escrito al lado o en la etiqueta.
 */
export function Avatar({ name, size = 44, className }: AvatarProps) {
  const letters = name ? initials(name) : '';
  const large = size >= 72;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cx('items-center justify-center rounded-full bg-selected', className)}
      style={{ width: size, height: size }}
    >
      {letters ? (
        <NativeText
          allowFontScaling={false}
          className={cx('text-link', large ? 'text-title-1' : 'text-callout')}
        >
          {letters}
        </NativeText>
      ) : (
        <Person size={Math.round(size * 0.5)} color="link" />
      )}
    </View>
  );
}
