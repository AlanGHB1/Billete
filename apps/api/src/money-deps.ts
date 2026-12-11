import { createCipher, DEV_ENCRYPTION_KEY, type Cipher } from './lib/crypto';
import { createFakeBinanceProvider } from './providers/binance';
import { createFakeKycVerifier, type KycVerifier } from './providers/kyc';
import type { PayoutProviders } from './providers/payouts';
import { createFakePaypalProvider } from './providers/paypal';

/** Lo que necesitan los módulos de dinero (Mi dinero, KYC, cuentas para cobrar y retiros). */
export interface MoneyDeps {
  /** Cifra y descifra los datos sensibles (`ENCRYPTION_KEY`). */
  cipher: Cipher;
  payoutProviders: PayoutProviders;
  kycVerifier: KycVerifier;
  /** Reloj inyectable para los tests. */
  now: () => Date;
}

/**
 * Dependencias de desarrollo: clave de cifrado fija y proveedores falsos, **sin red**.
 * `index.ts` arma las de verdad desde las variables de entorno; producción no arranca con las
 * falsas (`env.ts`).
 */
export function createDevMoneyDeps(overrides: Partial<MoneyDeps> = {}): MoneyDeps {
  return {
    cipher: createCipher(DEV_ENCRYPTION_KEY),
    payoutProviders: {
      paypal: createFakePaypalProvider(),
      binance: createFakeBinanceProvider(),
    },
    kycVerifier: createFakeKycVerifier(),
    now: () => new Date(),
    ...overrides,
  };
}
