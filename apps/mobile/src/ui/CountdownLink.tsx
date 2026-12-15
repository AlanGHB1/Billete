import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { Text } from './Text';

export interface CountdownLinkProps {
  /** «Mandar el código otra vez». */
  label: string;
  /** Mientras espera: «Mandar el código otra vez (0:25)». Recibe el tiempo ya escrito. */
  waitingLabel: (time: string) => string;
  /** Espera antes de poder tocarlo. 30 s para reenviar el código (CLAUDE.md §7). */
  seconds?: number;
  /** Al cambiar, la cuenta empieza de nuevo (por ejemplo, cada vez que se manda un código). */
  restartKey?: number | string;
  onPress: () => void;
}

/** «0:25» */
export function formatCountdown(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Enlace que se enciende cuando termina la cuenta atrás: reenviar el código. */
export function CountdownLink({ restartKey, ...props }: CountdownLinkProps) {
  // Cambiar la `key` vuelve a montar la cuenta: empieza otra vez desde `seconds`.
  return <Countdown key={restartKey} {...props} />;
}

function Countdown({
  label,
  waitingLabel,
  seconds = 30,
  onPress,
}: Omit<CountdownLinkProps, 'restartKey'>) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const timer = setInterval(() => {
      setLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const waiting = left > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: waiting }}
      disabled={waiting}
      onPress={onPress}
      className="min-h-11 justify-center self-start active:opacity-60"
    >
      <Text variant="callout" tone={waiting ? 'secondary' : 'link'} className="font-semibold">
        {waiting ? waitingLabel(formatCountdown(left)) : label}
      </Text>
    </Pressable>
  );
}
