import { createFakePayoutProvider, type FakePayoutProviderOptions } from '../payouts';

/**
 * PayPal (Payouts API). **Por ahora solo existe la implementación falsa** (sin red).
 *
 * Lo que hará la real (pendiente: cuenta empresa de PayPal aprobada, CLAUDE.md §18):
 * - `send`: `POST /v1/payments/payouts` con `sender_batch_id = payoutId` (idempotencia del lado
 *   de PayPal), `recipient_type: EMAIL` y el monto neto en USD. Devuelve `processing` con el
 *   `payout_batch_id` como referencia.
 * - `parseWebhook`: verificar la firma con `POST /v1/notifications/verify-webhook-signature`
 *   (headers `PAYPAL-TRANSMISSION-*` y `PAYPAL-AUTH-ALGO`, con `PAYPAL_WEBHOOK_ID`) y traducir
 *   `PAYMENT.PAYOUTS-ITEM.SUCCEEDED` → `completed` y `…UNCLAIMED` / `…FAILED` / `…RETURNED` →
 *   `failed` (`RECEIVER_UNREGISTERED` = `destination_not_found`).
 * - Variables: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_ENV`.
 */
export function createFakePaypalProvider(options: Omit<FakePayoutProviderOptions, 'method'> = {}) {
  return createFakePayoutProvider({ ...options, method: 'paypal' });
}
