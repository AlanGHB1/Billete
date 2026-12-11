import { AppError, type PayoutFailureCode, type PayoutMethod } from '@billete/shared';
import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Interfaz de los proveedores que pagan los retiros (PayPal Payouts, Binance Pay). CLAUDE.md §4:
 * lo externo va detrás de una interfaz, con una implementación real y una falsa (tests y
 * desarrollo). **La falsa nunca usa la red.**
 */

export interface PayoutSendInput {
  /** Nuestro id del retiro. Es también la clave de idempotencia ante el proveedor. */
  payoutId: string;
  /** Lo que llega a la persona (ya sin la comisión). */
  amountCents: number;
  currency: 'USD';
  /** Correo de PayPal o Pay ID de Binance, ya descifrado. Nunca va a los logs. */
  destination: string;
}

export type PayoutSendResult =
  /** El proveedor lo aceptó y avisará por webhook. */
  | { status: 'processing'; providerRef: string }
  | { status: 'completed'; providerRef: string }
  | { status: 'failed'; providerRef: string | null; failureCode: PayoutFailureCode };

/** Evento de webhook ya verificado y traducido a lo nuestro. */
export interface PayoutWebhookEvent {
  /** Id del evento en el proveedor: no se procesa dos veces (`provider_events`). */
  eventId: string;
  /** Tipo original, para guardarlo. */
  eventType: string;
  outcome: 'completed' | 'failed' | 'ignored';
  providerRef: string | null;
  failureCode: PayoutFailureCode | null;
  /** Cuerpo del evento tal como llegó (se guarda crudo). */
  payload: unknown;
}

export interface PayoutProvider {
  readonly method: PayoutMethod;
  send(input: PayoutSendInput): Promise<PayoutSendResult>;
  /** Verifica la firma y traduce el evento. Si la firma no vale: `WEBHOOK_SIGNATURE_INVALID`. */
  parseWebhook(rawBody: string, headers: Headers): Promise<PayoutWebhookEvent>;
}

export type PayoutProviders = Record<PayoutMethod, PayoutProvider>;

// ── Implementación falsa ────────────────────────────────────────────────────

/** Secreto de las firmas de los webhooks falsos. Público: solo sirve en desarrollo y tests. */
export const FAKE_WEBHOOK_SECRET = 'billete-fake-webhook-solo-desarrollo';
/** Header de la firma falsa: `t=<segundos>,v1=<hmac-sha256 hex de "t.cuerpo">`. */
export const FAKE_SIGNATURE_HEADER = 'x-fake-signature';
/** Un webhook firmado hace más de 5 minutos se rechaza (evita que se reenvíe uno viejo). */
const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

export type FakeOutcome = 'processing' | 'completed' | { failed: PayoutFailureCode };

export interface FakePayoutProviderOptions {
  method: PayoutMethod;
  secret?: string;
  /** Qué responde al pagar. Por defecto, `processing`: el resultado llega por webhook. */
  outcome?: (input: PayoutSendInput) => FakeOutcome;
  now?: () => Date;
}

function hmac(secret: string, timestamp: string, body: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

/** Firma un cuerpo como lo haría el proveedor falso. Para tests y para probar en local. */
export function signFakeWebhook(
  body: string,
  options: { secret?: string; now?: Date } = {},
): string {
  const timestamp = String(Math.floor((options.now ?? new Date()).getTime() / 1000));
  return `t=${timestamp},v1=${hmac(options.secret ?? FAKE_WEBHOOK_SECRET, timestamp, body)}`;
}

/** Referencia del proveedor falso: fija por retiro, como haría uno real con idempotencia. */
export function fakeProviderRef(method: PayoutMethod, payoutId: string): string {
  return `fake_${method}_${payoutId}`;
}

/**
 * Cuerpo de un webhook falso: `{ id, type: 'payout.completed' | 'payout.failed',
 * data: { provider_ref, failure_code? } }`.
 */
export function fakeWebhookBody(event: {
  id: string;
  /** `payout.completed` o `payout.failed`; otro tipo se guarda y se ignora. */
  type: string;
  providerRef: string;
  failureCode?: PayoutFailureCode;
}): string {
  return JSON.stringify({
    id: event.id,
    type: event.type,
    data: { provider_ref: event.providerRef, failure_code: event.failureCode },
  });
}

const FAILURE_CODES: readonly PayoutFailureCode[] = [
  'destination_not_found',
  'destination_invalid',
  'provider_rejected',
  'unknown',
];

function readFakeEvent(rawBody: string): {
  id: string;
  type: string;
  providerRef: string | null;
  failureCode: PayoutFailureCode | null;
  payload: unknown;
} {
  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    throw new AppError('VALIDATION_ERROR', 'Webhook sin JSON válido');
  }
  const event = payload as {
    id?: unknown;
    type?: unknown;
    data?: { provider_ref?: unknown; failure_code?: unknown };
  };
  if (typeof event.id !== 'string' || typeof event.type !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'Webhook sin id o tipo');
  }
  const ref = event.data?.provider_ref;
  const code = event.data?.failure_code;
  return {
    id: event.id,
    type: event.type,
    providerRef: typeof ref === 'string' ? ref : null,
    failureCode: FAILURE_CODES.find((known) => known === code) ?? null,
    payload,
  };
}

export function createFakePayoutProvider(options: FakePayoutProviderOptions): PayoutProvider {
  const secret = options.secret ?? FAKE_WEBHOOK_SECRET;
  const now = options.now ?? (() => new Date());
  const outcome = options.outcome ?? (() => 'processing' as const);

  return {
    method: options.method,

    send(input) {
      const providerRef = fakeProviderRef(options.method, input.payoutId);
      const result = outcome(input);
      if (result === 'processing' || result === 'completed') {
        return Promise.resolve({ status: result, providerRef });
      }
      return Promise.resolve({ status: 'failed', providerRef, failureCode: result.failed });
    },

    parseWebhook(rawBody, headers) {
      const header = headers.get(FAKE_SIGNATURE_HEADER) ?? '';
      const parts = Object.fromEntries(
        header.split(',').map((part) => {
          const [name, ...value] = part.split('=');
          return [name?.trim(), value.join('=').trim()];
        }),
      ) as Record<string, string | undefined>;
      const timestamp = parts.t;
      const signature = parts.v1;
      if (!timestamp || !signature || !/^\d+$/.test(timestamp)) {
        return Promise.reject(new AppError('WEBHOOK_SIGNATURE_INVALID'));
      }
      const age = Math.abs(now().getTime() / 1000 - Number(timestamp));
      const expected = Buffer.from(hmac(secret, timestamp, rawBody), 'hex');
      const received = Buffer.from(signature, 'hex');
      if (
        age > SIGNATURE_TOLERANCE_SECONDS ||
        expected.length !== received.length ||
        !timingSafeEqual(expected, received)
      ) {
        return Promise.reject(new AppError('WEBHOOK_SIGNATURE_INVALID'));
      }

      try {
        const event = readFakeEvent(rawBody);
        const outcome =
          event.type === 'payout.completed'
            ? 'completed'
            : event.type === 'payout.failed'
              ? 'failed'
              : 'ignored';
        return Promise.resolve({
          eventId: event.id,
          eventType: event.type,
          outcome,
          providerRef: event.providerRef,
          failureCode: outcome === 'failed' ? (event.failureCode ?? 'unknown') : null,
          payload: event.payload,
        });
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error(String(error)));
      }
    },
  };
}
