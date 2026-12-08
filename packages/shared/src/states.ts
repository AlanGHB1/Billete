import { z } from 'zod';

/**
 * Estados de las entidades principales (CLAUDE.md §9 y `docs/estados.md`).
 * Aquí solo viven los valores. Las transiciones permitidas son reglas del servidor
 * y viven en `apps/api/src/modules/<módulo>/state.ts`.
 */

/** Video enviado (`submissions.status`). */
export const SUBMISSION_STATUSES = [
  'submitted',
  'in_review',
  'counting',
  'payable',
  'paid',
  'rejected',
  'appealed',
  'rejected_final',
] as const;
export const submissionStatusSchema = z.enum(SUBMISSION_STATUSES);
export type SubmissionStatus = z.infer<typeof submissionStatusSchema>;

/** Retiro (`payouts.status`). */
export const PAYOUT_STATUSES = [
  'requested',
  'processing',
  'completed',
  'failed',
  'reversed',
] as const;
export const payoutStatusSchema = z.enum(PAYOUT_STATUSES);
export type PayoutStatus = z.infer<typeof payoutStatusSchema>;

/** Pedido de acceso a una campaña privada (`campaign_access_requests.status`). */
export const ACCESS_REQUEST_STATUSES = ['pending', 'approved', 'rejected'] as const;
export const accessRequestStatusSchema = z.enum(ACCESS_REQUEST_STATUSES);
export type AccessRequestStatus = z.infer<typeof accessRequestStatusSchema>;

/** Trabajo (`campaigns.status`). */
export const CAMPAIGN_STATUSES = ['draft', 'active', 'full', 'ended'] as const;
export const campaignStatusSchema = z.enum(CAMPAIGN_STATUSES);
export type CampaignStatus = z.infer<typeof campaignStatusSchema>;
