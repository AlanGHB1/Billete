import { ApiError } from '../../lib/api';
import type {
  AccountDelete,
  AccountDeletedResponse,
  AccountDeletionCheck,
  Me,
  MeUpdate,
} from '@billete/shared';

/**
 * Respuestas de demo de las mutaciones de Perfil. Imitan a la API real (`apps/api/src/modules/users`):
 * los GET salen de la foto (`src/lib/demo/snapshot.json`), que ya trae las rutas de Perfil.
 */

/** `PATCH /v1/me`: cambia solo lo que llega y el servidor vuelve a componer `name`. */
export function demoUpdatedMe(before: Me, input: MeUpdate): Me {
  const firstName = input.firstName ?? before.firstName;
  const lastName = input.lastName ?? before.lastName;
  const name = [firstName, lastName].filter(Boolean).join(' ') || before.name;
  return {
    ...before,
    firstName,
    lastName,
    name,
    themePref: input.themePref ?? before.themePref,
    fontScalePref: input.fontScalePref ?? before.fontScalePref,
  };
}

/**
 * `DELETE /v1/me`, con las mismas reglas que la API: con un retiro en camino no se puede
 * (`ACCOUNT_DELETION_BLOCKED`) y si el dinero cambió desde el aviso, `ACCOUNT_BALANCE_CHANGED`.
 */
export function demoDeleteAccount(
  check: AccountDeletionCheck,
  input: AccountDelete,
): AccountDeletedResponse {
  if (check.blockedBy || !check.canDelete) throw new ApiError('ACCOUNT_DELETION_BLOCKED', 409);
  if (
    check.availableCents !== input.acknowledgedAvailableCents ||
    check.pendingCents !== input.acknowledgedPendingCents
  ) {
    throw new ApiError('ACCOUNT_BALANCE_CHANGED', 409);
  }
  return { deleted: true };
}
