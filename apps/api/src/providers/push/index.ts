import type { NotificationParams } from '@billete/shared';
import type { Logger } from '../../lib/logger';

/**
 * Notificaciones push (CLAUDE.md §2: Expo Notifications con Expo Push Service). Interfaz con una
 * implementación **falsa** que solo escribe en el log, sin red (CLAUDE.md §4).
 *
 * La real (pendiente) usará `POST https://exp.host/--/api/v2/push/send` con `EXPO_ACCESS_TOKEN`,
 * en lotes de 100, y tendrá que:
 * - armar el título y el texto en el servidor (Expo los pide ya escritos): con los mismos textos
 *   de `notifications.json` de la app, o con los suyos;
 * - leer los recibos y borrar de `devices` los tokens que respondan `DeviceNotRegistered`.
 * Lo llamará el job `notifications.send` del worker (CLAUDE.md §10) cuando exista.
 */
export interface PushMessage {
  /** Token de Expo del teléfono. Nunca va entero a los logs. */
  to: string;
  titleKey: string;
  params: NotificationParams;
  /** Pantalla que abre al tocarla (va en `data`). */
  deepLink: string | null;
}

export interface PushSender {
  send(messages: readonly PushMessage[]): Promise<void>;
}

/** Deja ver solo el final del token, para poder seguirlo en los logs sin exponerlo. */
function maskToken(token: string): string {
  return `…${token.slice(-6)}`;
}

/** Falsa: escribe en el log qué se habría mandado (sin el token completo ni los textos). */
export function createConsolePushSender(logger: Pick<Logger, 'info'>): PushSender {
  return {
    send(messages) {
      for (const message of messages) {
        logger.info(
          { push: { to: maskToken(message.to), titleKey: message.titleKey } },
          'push (falso): no se manda nada',
        );
      }
      return Promise.resolve();
    },
  };
}

/** Para tests: guarda lo que se habría mandado. */
export function createRecordingPushSender(): PushSender & { sent: PushMessage[] } {
  const sent: PushMessage[] = [];
  return {
    sent,
    send(messages) {
      sent.push(...messages);
      return Promise.resolve();
    },
  };
}
