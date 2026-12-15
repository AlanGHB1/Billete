import type { OtpChannel } from '@billete/shared';
import { useState } from 'react';

/** El último pedido de código: a qué número (E.164) y por dónde salió. */
interface SentCode {
  phoneE164: string;
  channel: OtpChannel;
}

/** Quien manda el código de verdad (la API). Sin él, el envío es solo visual (R2e, provisional). */
export type SendCode = (phoneE164: string, channel: OtpChannel) => Promise<void>;

/**
 * Estado de «Mandarme el código» que comparten R2, R2b y R2e: el canal elegido para el próximo
 * envío y el último envío. El código vale solo para el número al que se mandó: si el número
 * cambia (otro texto u otro país), las casillas se esconden y hay que pedir otro. Si vuelve al
 * mismo número, el código de antes sigue valiendo.
 */
export function useCodeRequest(phoneE164: string | null, sendCode?: SendCode) {
  const [channel, setChannel] = useState<OtpChannel>('whatsapp');
  const [sent, setSent] = useState<SentCode | null>(null);
  const [sendCount, setSendCount] = useState(0);
  const [sending, setSending] = useState(false);
  /** Error del último intento, con el número al que iba: con otro número ya no se muestra. */
  const [failure, setFailure] = useState<{ phoneE164: string; error: unknown } | null>(null);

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
    sending,
    /** Por qué falló el último pedido para este número (para traducirlo con `errorMessageKey`). */
    error: failure !== null && failure.phoneE164 === phoneE164 ? failure.error : null,
    /** Pide un código para el número de ahora por el canal marcado. `true` si salió. */
    send: async (): Promise<boolean> => {
      if (!phoneE164 || sending) return false;
      setSending(true);
      setFailure(null);
      try {
        await sendCode?.(phoneE164, channel);
        setSent({ phoneE164, channel });
        setSendCount((n) => n + 1);
        return true;
      } catch (error) {
        setFailure({ phoneE164, error });
        return false;
      } finally {
        setSending(false);
      }
    },
  };
}
