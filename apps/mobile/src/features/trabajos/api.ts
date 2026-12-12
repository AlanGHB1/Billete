import {
  accessRequestResponseSchema,
  balanceSchema,
  jobDetailResponseSchema,
  jobJoinResponseSchema,
  jobListResponseSchema,
  myJobListResponseSchema,
  nextStepResponseSchema,
  slotAlertResponseSchema,
  type CampaignCategory,
} from '@billete/shared';
import { apiRequest } from '../../lib/api';
import { demoJoin, demoRequestAccess, demoSlotAlert } from './demo';

/**
 * Llamadas a la API de Trabajos (fase 3). Rutas y formas en `@billete/shared` (`jobs.ts`) y en
 * `docs/flujos.md`. En modo demo los GET salen de la foto y lo que cambia datos lo simula `demo.ts`.
 */

/** Tamaño de página de las listas (el máximo de la API es 100). */
export const PAGE_SIZE = 20;

function query(params: Record<string, string | number | undefined>): string {
  const pairs = Object.entries(params)
    .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`);
  return pairs.length > 0 ? `?${pairs.join('&')}` : '';
}

/** `GET /v1/campaigns` (S0a y S2). Sin sesión, las privadas llegan con candado. */
export function fetchJobs({ category, cursor }: { category?: CampaignCategory; cursor?: string }) {
  return apiRequest(`/v1/campaigns${query({ category, cursor, limit: PAGE_SIZE })}`, {
    schema: jobListResponseSchema,
  });
}

/** `GET /v1/campaigns/:id` (S3, S3·lleno y la cabecera de S2b). */
export function fetchJob(id: string) {
  return apiRequest(`/v1/campaigns/${encodeURIComponent(id)}`, {
    schema: jobDetailResponseSchema,
  });
}

/** `POST /v1/campaigns/:id/join` («Quiero este trabajo»). */
export function joinJob({ id, idempotencyKey }: { id: string; idempotencyKey: string }) {
  return apiRequest(`/v1/campaigns/${encodeURIComponent(id)}/join`, {
    method: 'POST',
    idempotencyKey,
    schema: jobJoinResponseSchema,
    demo: () => demoJoin(id),
  });
}

/** `POST /v1/campaigns/:id/access-requests` (S2b), con código de invitación opcional. */
export function requestAccess({
  id,
  inviteCode,
  idempotencyKey,
}: {
  id: string;
  inviteCode?: string;
  idempotencyKey: string;
}) {
  return apiRequest(`/v1/campaigns/${encodeURIComponent(id)}/access-requests`, {
    method: 'POST',
    body: inviteCode ? { inviteCode } : {},
    idempotencyKey,
    schema: accessRequestResponseSchema,
    demo: () => demoRequestAccess(id, inviteCode),
  });
}

/** `PUT` / `DELETE /v1/campaigns/:id/slot-alert` («Avísame si se abren lugares»). */
export function setSlotAlert({ id, enabled }: { id: string; enabled: boolean }) {
  return apiRequest(`/v1/campaigns/${encodeURIComponent(id)}/slot-alert`, {
    method: enabled ? 'PUT' : 'DELETE',
    schema: slotAlertResponseSchema,
    demo: () => demoSlotAlert(id, enabled),
  });
}

/** `GET /v1/me/campaigns` («Tus trabajos» de S1). */
export function fetchMyJobs() {
  return apiRequest(`/v1/me/campaigns${query({ limit: PAGE_SIZE })}`, {
    schema: myJobListResponseSchema,
  });
}

/** `GET /v1/me/next-step` («Tu siguiente paso» de S1). */
export function fetchNextStep() {
  return apiRequest('/v1/me/next-step', { schema: nextStepResponseSchema });
}

/**
 * `GET /v1/me/balance` para la tarjeta Billetera de S1. Es de «Mi dinero» (fase 6): cuando exista
 * `features/dinero`, Inicio debe usar su hook y esto se quita.
 */
export function fetchBalance() {
  return apiRequest('/v1/me/balance', { schema: balanceSchema });
}
