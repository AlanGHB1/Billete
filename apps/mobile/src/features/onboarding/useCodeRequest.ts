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
 * El envío de verdad lo hace la pantalla con `useSendOtp` (tarea 6) y, si sale bien, llama a
 * `markSent`.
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
    /**
     * Apunta que la API ya mandó el código a `to` por `via` (se llama en el `onSuccess` del envío,
     * con el número y el canal con los que se pidió, aunque la persona los cambie mientras tanto).
     */
    markSent: (to: string, via: OtpChannel) => {
      setSent({ phoneE164: to, channel: via });
      setSendCount((n) => n + 1);
    },
  };
}
