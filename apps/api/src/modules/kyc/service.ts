import type { Database } from '@billete/db';
import { AppError, type Kyc, type KycUpsert } from '@billete/shared';
import { assertActive, getAccountHolder } from '../../lib/account-holder';
import { maskTail } from '../../lib/mask';
import type { MoneyDeps } from '../../money-deps';
import * as repo from './repository';

/**
 * «Tus datos» para cobrar (S5a, S6a). Documento y dirección se guardan **cifrados** y nunca
 * vuelven en claro: el documento se muestra enmascarado y la dirección no se devuelve.
 */

/**
 * Tipo de documento según el país (CLAUDE.md §12: «Cédula» depende del país).
 * PROVISIONAL: solo Venezuela está claro por el mapa («Número de cédula»). Para EE. UU. y el
 * resto falta decidir qué documento se pide (pregunta abierta en docs/decisiones.md).
 */
const DOCUMENT_TYPE_BY_COUNTRY: Readonly<Record<string, string>> = { VE: 'cedula' };
const DEFAULT_DOCUMENT_TYPE = 'national_id';

export function documentTypeFor(countryCode: string): string {
  return DOCUMENT_TYPE_BY_COUNTRY[countryCode] ?? DEFAULT_DOCUMENT_TYPE;
}

function toResponse(row: repo.KycRow | undefined, deps: MoneyDeps): Kyc {
  if (!row) return { status: 'missing', kyc: null };
  return {
    status: row.verifiedAt ? 'verified' : 'pending',
    kyc: {
      legal_name: row.legalName,
      document_type: row.documentType,
      document_number_masked: maskTail(deps.cipher.decrypt(row.documentNumberEnc), 3),
      city: row.city,
      country_code: row.countryCode,
      verified_at: row.verifiedAt?.toISOString() ?? null,
      updated_at: row.updatedAt.toISOString(),
    },
  };
}

export async function getKyc(db: Database, deps: MoneyDeps, userId: string): Promise<Kyc> {
  return toResponse(await repo.findKyc(db, userId), deps);
}

/** ¿Puede retirar? Tiene «Tus datos» y están verificados. */
export async function isKycVerified(db: Database, userId: string): Promise<boolean> {
  const row = await repo.findKyc(db, userId);
  return Boolean(row?.verifiedAt);
}

/**
 * Guarda o corrige «Tus datos». El país es el de la cuenta. Se verifican **antes** de guardar:
 * si el proveedor los rechaza no se guarda nada (`KYC_REJECTED`). Corregirlos vuelve a
 * verificarlos.
 */
export async function upsertKyc(
  db: Database,
  deps: MoneyDeps,
  userId: string,
  input: KycUpsert,
): Promise<Kyc> {
  const holder = await getAccountHolder(db, userId);
  assertActive(holder);
  if (!holder.countryCode || !(await repo.isCountryEnabled(db, holder.countryCode))) {
    throw new AppError('COUNTRY_NOT_AVAILABLE');
  }

  const documentType = documentTypeFor(holder.countryCode);
  const documentNumber = input.document_number.toUpperCase();
  const result = await deps.kycVerifier.verify({
    userId,
    countryCode: holder.countryCode,
    documentType,
    documentNumber,
    legalName: input.legal_name,
  });
  if (result.status === 'rejected') throw new AppError('KYC_REJECTED');

  const row = await repo.upsertKyc(db, {
    userId,
    legalName: input.legal_name,
    documentType,
    documentNumberEnc: deps.cipher.encrypt(documentNumber),
    city: input.city,
    addressEnc: deps.cipher.encrypt(input.address),
    countryCode: holder.countryCode,
    verifiedAt: result.status === 'verified' ? deps.now() : null,
  });
  return toResponse(row, deps);
}
