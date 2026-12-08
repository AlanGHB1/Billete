import { View } from 'react-native';
import { cx } from './cx';
import { Text, type TextTone } from './Text';

/**
 * - `neutral`: en revisión, esperando.
 * - `action`: en marcha (contando vistas).
 * - `money`: dinero ganado o pagado.
 * - `pending`: en camino, lleno.
 * - `danger`: no aceptado, falló.
 */
export type StatusTone = 'neutral' | 'action' | 'money' | 'pending' | 'danger';

const PILL_CLASS: Record<StatusTone, string> = {
  neutral: 'bg-fill',
  action: 'bg-selected',
  money: 'bg-money-soft',
  pending: 'bg-pending-soft',
  danger: 'bg-danger-soft',
};

const TEXT_TONE: Record<StatusTone, TextTone> = {
  neutral: 'default',
  action: 'link',
  money: 'money',
  pending: 'pending',
  danger: 'danger',
};

/** Etiqueta de estado. Siempre lleva texto: el color nunca es lo único que informa. */
export function StatusPill({
  label,
  tone = 'neutral',
  className,
}: {
  label: string;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <View className={cx('self-start rounded-full px-3 py-1', PILL_CLASS[tone], className)}>
      <Text variant="callout" tone={TEXT_TONE[tone]}>
        {label}
      </Text>
    </View>
  );
}
