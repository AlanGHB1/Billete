import { createFakePayoutProvider, type FakePayoutProviderOptions } from '../payouts';

/**
 * Binance Pay (transferencias a Pay ID). **Por ahora solo existe la implementación falsa**
 * (sin red).
 *
 * Lo que hará la real (pendiente: comercio de Binance Pay aprobado, CLAUDE.md §18):
 * - `send`: transferencia al Pay ID con `requestId = payoutId` (idempotencia del lado de
 *   Binance), en USDT/USD según lo que se decida con el comercio. Devuelve la referencia de la
 *   orden.
 * - `parseWebhook`: verificar la firma RSA-SHA256 de los headers `BinancePay-Timestamp`,
 *   `BinancePay-Nonce`, `BinancePay-Signature` y `BinancePay-Certificate-SN` con el certificado
 *   público de Binance, y traducir el estado de la orden.
 * - Variables: `BINANCE_API_KEY`, `BINANCE_API_SECRET`.
 */
export function createFakeBinanceProvider(options: Omit<FakePayoutProviderOptions, 'method'> = {}) {
  return createFakePayoutProvider({ ...options, method: 'binance' });
}
