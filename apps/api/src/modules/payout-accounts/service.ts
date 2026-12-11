import type { Database } from '@billete/db';
import {
  AppError,
  type PayoutAccount,
  type PayoutAccountCreate,
  type PayoutAccountList,
  type PayoutMethodList,
} from '@billete/shared';
import { assertActive, getAccountHolder } from '../../lib/account-holder';
import { maskEmail, maskTail } from '../../lib/mask';
import type { MoneyDeps } from '../../money-deps';
import * as repo from './repository';

/**
 * Cuentas para cobrar (S5a2, S6b). El destino (correo de PayPal o Pay ID de Binance) se guarda
 * **cifrado**; las respuestas solo llevan `destination_masked`.
 */

export function toPayoutAccountResponse(row: repo.PayoutAccountRow): PayoutAccount {
  return {
    id: row.id,
    method: row.method,
    destination_masked: row.destinationMasked,
    is_primary: row.isPrimary,
    verified_at: row.verifiedAt?.toISOString() ?? null,
    created_at: row.createdAt.toISOString(),
  };
}

function maskDestination(input: PayoutAccountCreate): string {
  switch (input.method) {
    case 'paypal':
      return maskEmail(input.destination);
    case 'binance':
      return maskTail(input.destination);
  }
}

/** «Estas funcionan en Venezuela»: métodos activos en el país de la persona. */
export async function listMethods(db: Database, userId: string): Promise<PayoutMethodList> {
  const holder = await getAccountHolder(db, userId);
  if (!holder.countryCode) return { country_code: null, items: [] };
  const rows = await repo.findCountryMethods(db, holder.countryCode);
  return {
    country_code: holder.countryCode,
    items: rows.map((row) => ({
      method: row.method,
      fee_cents: row.feeCents,
      min_payout_cents: row.minPayoutCents,
      eta_text_key: row.etaTextKey,
    })),
  };
}

export async function listAccounts(db: Database, userId: string): Promise<PayoutAccountList> {
  const rows = await repo.listActiveAccounts(db, userId);
  return { items: rows.map(toPayoutAccountResponse) };
}

/**
 * Guarda la cuenta para cobrar. Sin código solo se puede la **primera** (S5a2: «Te lo pedimos
 * solo la primera vez»). Agregar otra o cambiarla exige un código por el canal de la persona
 * (CLAUDE.md §13), que todavía no está construido: responde `VERIFICATION_CODE_REQUIRED`.
 * Se cuentan también las archivadas: borrar y volver a crear no se salta el código.
 */
export async function createAccount(
  tx: Database,
  deps: MoneyDeps,
  userId: string,
  input: PayoutAccountCreate,
): Promise<PayoutAccount> {
  const holder = await getAccountHolder(tx, userId);
  assertActive(holder);
  const methods = holder.countryCode ? await repo.findCountryMethods(tx, holder.countryCode) : [];
  if (!methods.some((row) => row.method === input.method)) {
    throw new AppError('PAYOUT_METHOD_NOT_AVAILABLE');
  }
  if ((await repo.countAllAccounts(tx, userId)) > 0) {
    throw new AppError('VERIFICATION_CODE_REQUIRED');
  }

  const row = await repo.insertAccount(tx, {
    userId,
    method: input.method,
    destinationEnc: deps.cipher.encrypt(input.destination),
    destinationMasked: maskDestination(input),
    isPrimary: true,
  });
  return toPayoutAccountResponse(row);
}

/**
 * Quita una cuenta: se **archiva** (los retiros viejos la siguen apuntando). Si era la principal,
 * la más nueva de las que quedan pasa a serlo.
 */
export async function removeAccount(
  db: Database,
  deps: MoneyDeps,
  userId: string,
  id: string,
): Promise<void> {
  const holder = await getAccountHolder(db, userId);
  assertActive(holder);
  await db.transaction(async (tx) => {
    const row = await repo.findOwnAccount(tx, userId, id);
    if (!row || row.archivedAt) throw new AppError('NOT_FOUND');
    await repo.archiveAccount(tx, row.id, deps.now());
    if (row.isPrimary) await repo.promoteNewestToPrimary(tx, userId, row.id);
  });
}
