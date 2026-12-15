import type { OtpChannel } from '@billete/shared';

/** Quien manda el código por WhatsApp o SMS. El proveedor real está pendiente (CLAUDE.md §17). */
export interface OtpSender {
  send(message: { phoneE164: string; code: string; channel: OtpChannel }): Promise<void>;
}

/** «+584125550134» → «+58••••••••34»: nunca se escribe un número completo. */
export function maskPhone(phoneE164: string): string {
  if (phoneE164.length <= 6) return '•'.repeat(phoneE164.length);
  return `${phoneE164.slice(0, 3)}${'•'.repeat(phoneE164.length - 5)}${phoneE164.slice(-2)}`;
}

/**
 * Para desarrollo: escribe el código en la consola del servidor en vez de mandarlo.
 * `write` recibe la línea (la API la saca por la consola). En producción la API no arranca con
 * este (ver `apps/api/src/env.ts`).
 */
export function createConsoleOtpSender(write: (line: string) => void): OtpSender {
  return {
    send: ({ phoneE164, code, channel }) => {
      write(`[desarrollo] Código por ${channel} para ${maskPhone(phoneE164)}: ${code}`);
      return Promise.resolve();
    },
  };
}
