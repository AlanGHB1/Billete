import { AppError, type SubmissionStatus } from '@billete/shared';

/**
 * Máquina de estados del video (CLAUDE.md §9, docs/estados.md):
 *
 *   submitted ──review──▶ in_review ──accept──▶ counting ──window_closed──▶ payable ──released──▶ paid
 *                            └──reject──▶ rejected ──appeal──▶ appealed ──accept──▶ counting
 *                                                                 └──reject──▶ rejected_final
 *
 * Cualquier otra transición lanza `INVALID_TRANSITION`.
 */
export const SUBMISSION_TRANSITIONS: Readonly<
  Record<SubmissionStatus, readonly SubmissionStatus[]>
> = {
  submitted: ['in_review'],
  in_review: ['counting', 'rejected'],
  counting: ['payable'],
  payable: ['paid'],
  paid: [],
  rejected: ['appealed'],
  appealed: ['counting', 'rejected_final'],
  rejected_final: [],
};

export function canTransition(from: SubmissionStatus, to: SubmissionStatus): boolean {
  return SUBMISSION_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: SubmissionStatus, to: SubmissionStatus): void {
  if (!canTransition(from, to)) {
    throw new AppError('INVALID_TRANSITION', `Video: ${from} → ${to} no está permitido`);
  }
}

/** Videos aceptados: cuentan vistas, esperan el pago o ya se pagaron. */
export const ACCEPTED_STATUSES: readonly SubmissionStatus[] = ['counting', 'payable', 'paid'];
