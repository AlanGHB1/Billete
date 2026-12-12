import type { Database } from '@billete/db';
import {
  AppError,
  CURRENT_TERMS_VERSION,
  formatPhone,
  type AccountDelete,
  type AccountDeletedResponse,
  type AccountDeletionCheck,
  type Me,
  type MeUpdate,
  type PayoutStatus,
  type TermsStatus,
} from '@billete/shared';
import { writeOutboxEvent } from '../../lib/outbox';
import * as ledger from '../ledger/service';
import * as repo from './repository';

/**
 * Perfil y ajustes (S6, S6a, S6d, S6e, S6h y el tema), fase 8–9.
 *
 * Borrar la cuenta (CLAUDE.md §13: «Primero avisa si hay saldo. Después anonimiza»):
 * - antes, `GET /v1/me/deletion` dice cuánto dinero queda y si algo lo impide;
 * - el borrado **anonimiza** (no borra filas con historia) y **nunca toca el ledger**: el dinero
 *   que quede sigue asentado a nombre de la cuenta anonimizada. Qué pasa con ese dinero es la
 *   pregunta abierta #6 (decisiones.md);
 * - con un retiro en camino no se puede (`ACCOUNT_DELETION_BLOCKED`): si fallara, el dinero
 *   volvería a una cuenta sin dueño;
 * - la app repite el dinero que mostró; si cambió, `ACCOUNT_BALANCE_CHANGED`.
 *
 * No hay worker todavía: el borrado se hace en la misma petición y deja el evento
 * `account.deleted` en el outbox para lo que falta (borrar archivos de Storage).
 */

/** Retiros que todavía no terminaron (los mismos que «Tu retiro va en camino»). */
const IN_FLIGHT: readonly PayoutStatus[] = ['requested', 'processing', 'failed'];

/** Todo lo que pasó a «Tu dinero» por videos desde siempre («Ganaste $124.80 en Billete»). */
async function totalEarnedCents(db: Database, userId: string): Promise<number> {
  const accounts = await ledger.findUserAccounts(db, userId);
  if (!accounts.available) return 0;
  return ledger.sumAccountByTypeSince(db, accounts.available, 'earning_release', new Date(0));
}

async function profileOrFail(db: Database, userId: string): Promise<repo.ProfileRow> {
  const row = await repo.findProfile(db, userId);
  if (!row || row.status === 'deleted') throw new AppError('UNAUTHORIZED');
  return row;
}

function toMe(row: repo.ProfileRow, earnedCents: number): Me {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    name: row.name,
    phone: row.phoneE164 ? { e164: row.phoneE164, display: formatPhone(row.phoneE164) } : null,
    countryCode: row.countryCode,
    // La foto llegará con la subida a Storage (bucket `avatars`, URL firmada). Hoy no hay.
    photoUrl: null,
    themePref: row.themePref,
    fontScalePref: row.fontScalePref,
    terms:
      row.termsVersionAccepted && row.termsAcceptedAt
        ? { version: row.termsVersionAccepted, acceptedAt: row.termsAcceptedAt.toISOString() }
        : null,
    totalEarnedCents: earnedCents,
    currency: 'USD',
  };
}

export async function getMe(db: Database, userId: string): Promise<Me> {
  const row = await profileOrFail(db, userId);
  return toMe(row, await totalEarnedCents(db, userId));
}

/** S6a «Guardar cambios», S6h y el tema. `name` («nombre apellido») se recompone aquí. */
export async function updateMe(db: Database, userId: string, input: MeUpdate): Promise<Me> {
  const current = await profileOrFail(db, userId);
  const firstName = input.firstName ?? current.firstName;
  const lastName = input.lastName ?? current.lastName;
  const nameChanged = input.firstName !== undefined || input.lastName !== undefined;
  await repo.updateProfile(db, userId, {
    ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
    ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
    ...(nameChanged
      ? { name: [firstName, lastName].filter((part) => part && part.length > 0).join(' ') }
      : {}),
    ...(input.themePref ? { themePref: input.themePref } : {}),
    ...(input.fontScalePref ? { fontScalePref: input.fontScalePref } : {}),
  });
  return getMe(db, userId);
}

/** S6d: lo que aceptó y la versión vigente para su país. */
export async function getTerms(db: Database, userId: string): Promise<TermsStatus> {
  const row = await profileOrFail(db, userId);
  const acceptedVersion = row.termsVersionAccepted;
  const [acceptedUrl, currentUrl] = await Promise.all([
    acceptedVersion ? repo.findTermsUrl(db, acceptedVersion, row.countryCode) : null,
    repo.findTermsUrl(db, CURRENT_TERMS_VERSION, row.countryCode),
  ]);
  return {
    accepted:
      acceptedVersion && row.termsAcceptedAt
        ? {
            version: acceptedVersion,
            acceptedAt: row.termsAcceptedAt.toISOString(),
            url: acceptedUrl,
          }
        : null,
    current: { version: CURRENT_TERMS_VERSION, url: currentUrl },
    upToDate: acceptedVersion === CURRENT_TERMS_VERSION,
  };
}

// ── Borrar cuenta (S6e) ────────────────────────────────────────────────────

async function deletionCheck(db: Database, userId: string): Promise<AccountDeletionCheck> {
  const [{ availableCents, pendingCents }, inFlight] = await Promise.all([
    ledger.userBalances(db, userId),
    repo.countPayouts(db, userId, IN_FLIGHT),
  ]);
  const blockedBy = inFlight > 0 ? 'payout_in_flight' : null;
  return {
    currency: 'USD',
    availableCents,
    pendingCents,
    hasMoney: availableCents > 0 || pendingCents > 0,
    blockedBy,
    canDelete: blockedBy === null,
  };
}

/** S6e antes de confirmar: «Todavía tienes $22.50 · Retíralo antes». */
export async function getDeletionCheck(
  db: Database,
  userId: string,
): Promise<AccountDeletionCheck> {
  await profileOrFail(db, userId);
  return deletionCheck(db, userId);
}

/** S6e «Borrar mi cuenta». */
export async function deleteAccount(
  db: Database,
  userId: string,
  input: AccountDelete,
  now: Date,
): Promise<AccountDeletedResponse> {
  await db.transaction(async (tx) => {
    // Bloquea la persona y su «Tu dinero»: un retiro a la vez no puede colarse entre la
    // comprobación y el borrado (el retiro bloquea la misma cuenta del ledger).
    const profile = await repo.findProfile(tx, userId, { lock: true });
    if (!profile || profile.status === 'deleted') throw new AppError('UNAUTHORIZED');
    const userAccounts = await ledger.findUserAccounts(tx, userId);
    if (userAccounts.available) await ledger.lockAvailable(tx, userId);

    // Una cuenta del equipo se gestiona desde el panel, no desde la app.
    if (await repo.hasStaffRole(tx, userId)) {
      throw new AppError('FORBIDDEN', 'Las cuentas del equipo no se borran desde la app');
    }

    const check = await deletionCheck(tx, userId);
    if (check.blockedBy) throw new AppError('ACCOUNT_DELETION_BLOCKED');
    if (
      check.availableCents !== input.acknowledgedAvailableCents ||
      check.pendingCents !== input.acknowledgedPendingCents
    ) {
      throw new AppError('ACCOUNT_BALANCE_CHANGED');
    }

    const keepKyc = (await repo.countPayouts(tx, userId)) > 0;
    await repo.anonymizeUser(tx, { userId, keepKyc, at: now });

    // Sin datos personales: solo lo que hace falta para explicar el dinero que quedó.
    await repo.insertAudit(tx, {
      actorId: userId,
      action: 'account.deleted',
      entityId: userId,
      after: {
        availableCents: check.availableCents,
        pendingCents: check.pendingCents,
        kycKept: keepKyc,
      },
    });
    await writeOutboxEvent(tx, 'account.deleted', { userId });
  });
  return { deleted: true };
}
