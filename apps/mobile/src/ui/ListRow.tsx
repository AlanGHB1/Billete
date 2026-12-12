import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { cx } from './cx';
import { ChevronRight } from './icons/ChevronRight';
import { Text, type TextTone } from './Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** A la derecha: un monto, un estado… */
  trailing?: ReactNode;
  /** Si abre algo, la fila entera se puede tocar y muestra «›». */
  onPress?: () => void;
  /** Línea debajo (todas menos la última de una burbuja). */
  separator?: boolean;
  accessibilityLabel?: string;
  /** A la izquierda: el icono de la opción (Perfil). */
  leading?: ReactNode;
  /** Color del título: `danger` en «Cerrar sesión». */
  titleTone?: TextTone;
}

/** Fila de una lista: movimientos, trabajos, ajustes. Se lee como un solo elemento. */
export function ListRow({
  title,
  subtitle,
  trailing,
  onPress,
  separator = false,
  accessibilityLabel,
  leading,
  titleTone = 'default',
}: ListRowProps) {
  const rowClass = cx(
    'min-h-14 flex-row items-center gap-3 px-4 py-3',
    separator && 'border-b border-separator',
  );
  const content = (
    <>
      {leading}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text variant="headline" tone={titleTone}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="subhead" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? <ChevronRight /> : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        className={cx(rowClass, 'active:bg-fill')}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View accessible accessibilityLabel={accessibilityLabel} className={rowClass}>
      {content}
    </View>
  );
}
