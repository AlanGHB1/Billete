import type { OtpChannel } from '@billete/shared';
import { useState } from 'react';

/** El último pedido de código: a qué número (E.164) y por dónde salió. */
interface SentCode {
  phoneE164: string;
  channel: OtpChannel;
}

/**
 * Estado de «Mandarme el código» que comparten R2, R2b y R2e: el canal elegido para el próximo
 * envío y el último envío. El código vale solo para el número al que se mandó: si el número
 * cambia (otro texto u otro país), las casillas se esconden y hay que pedir otro. Si vuelve al
 * mismo número, el código de antes sigue valiendo.
 *
 * La tarea 6 conecta `send` con la API (`POST /api/auth/phone-number/send-otp`).
 */
export function useCodeRequest(phoneE164: string | null) {
  const [channel, setChannel] = useState<OtpChannel>('whatsapp');
  const [sent, setSent] = useState<SentCode | null>(null);
  const [sendCount, setSendCount] = useState(0);

  const current = sent !== null && sent.phoneE164 === phoneE164 ? sent : null;

  return {
    /** Canal marcado para el próximo envío. */
    channel,
    setChannel,
    /** Canal del último código mandado a **este** número; `null` si aún no se pidió. */
    sentChannel: current?.channel ?? null,
    codeSent: current !== null,
    /** Cambia con cada envío: reinicia la cuenta atrás de 30 s. */
    sendCount,
    /** Pide un código para el número de ahora por el canal marcado. */
    send: () => {
      if (!phoneE164) return;
      setSent({ phoneE164, channel });
      setSendCount((n) => n + 1);
    },
  };
}
