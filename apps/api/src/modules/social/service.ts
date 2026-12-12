import type { Database } from '@billete/db';
import {
  AppError,
  type SocialAccount,
  type SocialAccountConnect,
  type SocialAccountList,
  type SocialPlatform,
} from '@billete/shared';
import { assertActive, getAccountHolder } from '../../lib/account-holder';
import { isUniqueViolation } from '../../lib/db-errors';
import type { PublishDeps } from '../../publish-deps';
import type { SocialTokens } from '../../providers/social';
import * as repo from './repository';

/**
 * Redes conectadas (S4b, S4c, S6c). Una cuenta de la red solo puede estar en una persona de
 * Billete, y cada persona tiene como mucho una cuenta activa por red. Los tokens se guardan
 * **cifrados** y nunca salen de la API.
 */

export function toSocialAccountResponse(row: repo.SocialAccountRow): SocialAccount {
  return {
    id: row.id,
    platform: row.platform,
    handle: row.handle,
    // Las desconectadas no se devuelven nunca (`listConnected`).
    status: row.status === 'expired' ? 'expired' : 'active',
    followerCount: row.followerCount,
    connectedAt: row.connectedAt.toISOString(),
  };
}

export async function listAccounts(db: Database, userId: string): Promise<SocialAccountList> {
  const rows = await repo.listConnected(db, userId);
  return { items: rows.map(toSocialAccountResponse) };
}

/** Tokens de una cuenta, descifrados. `null` si no hay (cuentas del seed o desconectadas). */
export function readTokens(deps: PublishDeps, row: repo.SocialAccountRow): SocialTokens | null {
  return row.tokensEnc ? (JSON.parse(deps.cipher.decrypt(row.tokensEnc)) as SocialTokens) : null;
}

/**
 * Conecta la cuenta (S4b «Conectar»). Primero la red cambia el código por los tokens (fuera de
 * la transacción: es una llamada a la red); después, en una transacción:
 * - si esa cuenta ya es de otra persona → `SOCIAL_ACCOUNT_IN_USE`;
 * - si la persona tiene **otra** cuenta de esa red conectada → `SOCIAL_ACCOUNT_ALREADY_CONNECTED`;
 * - si es la misma cuenta (volver a conectar, o reconectar una vencida): se actualizan los tokens.
 */
export async function connectAccount(
  db: Database,
  deps: PublishDeps,
  userId: string,
  input: SocialAccountConnect,
): Promise<{ account: SocialAccount; created: boolean }> {
  assertActive(await getAccountHolder(db, userId));
  const result = await deps.social[input.platform].connect({
    code: input.code,
    redirectUri: input.redirectUri,
  });
  if (!result) throw new AppError('SOCIAL_AUTH_FAILED');
  const { profile, tokens } = result;
  const now = deps.now();
  const tokensEnc = deps.cipher.encrypt(JSON.stringify(tokens));

  try {
    return await db.transaction(async (tx) => {
      const existing = await repo.findByExternalId(tx, input.platform, profile.externalId);
      if (existing && existing.userId !== userId) throw new AppError('SOCIAL_ACCOUNT_IN_USE');
      const current = await repo.findConnected(tx, userId, input.platform);
      if (current && current.externalId !== profile.externalId) {
        throw new AppError('SOCIAL_ACCOUNT_ALREADY_CONNECTED');
      }

      const stats = { followerCount: profile.followerCount, statsUpdatedAt: now };
      if (existing) {
        const row = await repo.updateAccount(tx, existing.id, {
          handle: profile.handle,
          tokensEnc,
          status: 'active',
          ...stats,
        });
        return { account: toSocialAccountResponse(row), created: false };
      }
      const row = await repo.insertAccount(tx, {
        userId,
        platform: input.platform,
        handle: profile.handle,
        externalId: profile.externalId,
        tokensEnc,
        connectedAt: now,
        ...stats,
      });
      return { account: toSocialAccountResponse(row), created: true };
    });
  } catch (error) {
    // Otra persona conectó la misma cuenta justo a la vez.
    if (isUniqueViolation(error)) throw new AppError('SOCIAL_ACCOUNT_IN_USE');
    throw error;
  }
}

/**
 * «Desconectar TikTok» (S6c): borra los tokens y la marca desconectada. Los videos ya enviados
 * quedan como están (qué pasa con sus vistas es la pregunta abierta #23).
 */
export async function disconnectAccount(
  db: Database,
  userId: string,
  platform: SocialPlatform,
): Promise<void> {
  const current = await repo.findConnected(db, userId, platform);
  if (!current) throw new AppError('NOT_FOUND', 'No hay una cuenta conectada de esa red');
  await repo.updateAccount(db, current.id, { status: 'revoked', tokensEnc: null });
}
