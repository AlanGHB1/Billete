import { View } from 'react-native';
import { cx } from './cx';

export interface ProgressBarProps {
  /** Cuánto lleva, de 0 a 1. Lo de fuera se recorta. */
  progress: number;
  /** Qué mide, para el lector de pantalla: «Llevas $3.70 de $10.00». Obligatorio. */
  accessibilityLabel: string;
  /** `money`: hacia el mínimo para retirar (S5·<5). `action`: pasos y avances. */
  tone?: 'money' | 'action';
  className?: string;
}

const FILL_CLASS = { money: 'bg-money', action: 'bg-action' } as const;

/**
 * Barra de progreso (S5·<5 «Te faltan $X para retirar»). Es solo un dibujo: el texto con los
 * números va al lado. La proporción la pasa quien la usa; aquí no se calcula ningún dinero.
 */
export function ProgressBar({
  progress,
  accessibilityLabel,
  tone = 'money',
  className,
}: ProgressBarProps) {
  const clamped = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const percent = Math.round(clamped * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      className={cx('h-2.5 w-full overflow-hidden rounded-full bg-fill', className)}
    >
      <View
        className={cx('h-full rounded-full', FILL_CLASS[tone])}
        style={{ width: `${percent}%` }}
      />
    </View>
  );
}
