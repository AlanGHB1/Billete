/**
 * Verificación de «Tus datos» (KYC). CLAUDE.md no elige proveedor todavía (pregunta abierta en
 * docs/decisiones.md): se programa contra esta interfaz con una implementación falsa.
 */

export interface KycVerifyInput {
  userId: string;
  countryCode: string;
  documentType: string;
  /** En claro, solo en memoria. Nunca va a los logs. */
  documentNumber: string;
  legalName: string;
}

export type KycVerifyResult =
  { status: 'verified' } | { status: 'pending' } | { status: 'rejected' };

export interface KycVerifier {
  verify(input: KycVerifyInput): Promise<KycVerifyResult>;
}

/** Falsa: acepta todo al instante (o lo que diga `decide`, para los tests). Sin red. */
export function createFakeKycVerifier(
  decide: (input: KycVerifyInput) => KycVerifyResult['status'] = () => 'verified',
): KycVerifier {
  return {
    verify: (input) => Promise.resolve({ status: decide(input) }),
  };
}
