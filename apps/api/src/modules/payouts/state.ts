import { AppError, type PayoutStatus } from '@billete/shared';

/**
 * Máquina de estados del retiro (CLAUDE.md §9, docs/estados.md):
 *
 *   requested ──▶ processing ──provider_ok──▶ completed
 *                     └──provider_fail──▶ failed ──auto──▶ reversed
 *
 * Cualquier otra transición lanza `INVALID_TRANSITION`.
 */
export const PAYOUT_TRANSITIONS: Readonly<Record<PayoutStatus, readonly PayoutStatus[]>> = {
  requested: ['processing'],
  processing: ['completed', 'failed'],
  failed: ['reversed'],
  completed: [],
  reversed: [],
};

export function canTransition(from: PayoutStatus, to: PayoutStatus): boolean {
  return PAYOUT_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: PayoutStatus, to: PayoutStatus): void {
  if (!canTransition(from, to)) {
    throw new AppError('INVALID_TRANSITION', `Retiro: ${from} → ${to} no está permitido`);
  }
}

/** Retiros que todavía no terminaron: «Tu retiro va en camino». */
export const IN_FLIGHT_STATUSES: readonly PayoutStatus[] = ['requested', 'processing'];
