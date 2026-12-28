import type { CampaignCategory, JobDetailResponse } from '@billete/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { newIdempotencyKey } from '../../lib/api';
import {
  fetchBalance,
  fetchJob,
  fetchJobs,
  fetchMyJobs,
  fetchNextStep,
  joinJob,
  requestAccess,
  setSlotAlert,
} from './api';

/** Claves de TanStack Query de Trabajos. Al entrar o salir se vacía toda la caché (`DataProvider`). */
export const jobsKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobsKeys.all, 'list'] as const,
  list: (category?: CampaignCategory) => [...jobsKeys.lists(), category ?? 'all'] as const,
  detail: (id: string) => [...jobsKeys.all, 'detail', id] as const,
  mine: () => [...jobsKeys.all, 'mine'] as const,
  nextStep: () => [...jobsKeys.all, 'next-step'] as const,
  /** Saldo de la Billetera (fase 6). Se mudará a `features/dinero`. */
  balance: () => ['wallet', 'balance'] as const,
};

/** S0a y S2: lista por páginas (cursor), con filtro de categoría opcional. */
export function useJobList(category?: CampaignCategory, options: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    enabled: options.enabled ?? true,
    queryKey: jobsKeys.list(category),
    queryFn: ({ pageParam }) => fetchJobs({ category, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useJob(id: string) {
  return useQuery({ queryKey: jobsKeys.detail(id), queryFn: () => fetchJob(id) });
}

export function useMyJobs(options: { enabled?: boolean } = {}) {
  return useQuery({
    enabled: options.enabled ?? true,
    queryKey: jobsKeys.mine(),
    queryFn: fetchMyJobs,
  });
}

export function useNextStep() {
  return useQuery({ queryKey: jobsKeys.nextStep(), queryFn: fetchNextStep });
}

export function useBalance() {
  return useQuery({ queryKey: jobsKeys.balance(), queryFn: fetchBalance });
}

/**
 * Una `Idempotency-Key` por intento de la persona: si falla y vuelve a tocar, se manda la misma
 * (no se duplica nada); después de un éxito se pide una nueva.
 */
function useIdempotencyKey() {
  const key = useRef<string | null>(null);
  return {
    current: () => (key.current ??= newIdempotencyKey()),
    reset: () => {
      key.current = null;
    },
  };
}

/** Lo que cambia al tomar un trabajo o pedir acceso: listas, detalle e Inicio. */
function useInvalidateJob() {
  const queryClient = useQueryClient();
  return (id: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: jobsKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: jobsKeys.detail(id) }),
      queryClient.invalidateQueries({ queryKey: jobsKeys.mine() }),
      queryClient.invalidateQueries({ queryKey: jobsKeys.nextStep() }),
    ]);
}

/** «Quiero este trabajo» (S3). */
export function useJoinJob(id: string) {
  const key = useIdempotencyKey();
  const invalidate = useInvalidateJob();
  return useMutation({
    mutationFn: () => joinJob({ id, idempotencyKey: key.current() }),
    onSuccess: async () => {
      key.reset();
      await invalidate(id);
    },
    onError: async () => {
      // Puede que se haya llenado mientras miraba: el detalle se vuelve a pedir.
      await invalidate(id);
    },
  });
}

/** «Pedir acceso» (S2b), con código opcional. */
export function useRequestAccess(id: string) {
  const key = useIdempotencyKey();
  const invalidate = useInvalidateJob();
  return useMutation({
    mutationFn: ({ inviteCode }: { inviteCode?: string }) =>
      requestAccess({ id, inviteCode, idempotencyKey: key.current() }),
    onSuccess: async () => {
      key.reset();
      await invalidate(id);
    },
  });
}

/**
 * «Avísame si se abren lugares» (S3·lleno). No mueve dinero: se pinta al momento con la respuesta
 * en el detalle guardado, sin esperar a pedirlo otra vez.
 */
export function useSlotAlert(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => setSlotAlert({ id, enabled }),
    onSuccess: async ({ slotAlert }) => {
      queryClient.setQueryData<JobDetailResponse>(jobsKeys.detail(id), (job) =>
        job && !job.locked && job.viewer ? { ...job, viewer: { ...job.viewer, slotAlert } } : job,
      );
      await queryClient.invalidateQueries({ queryKey: jobsKeys.lists() });
    },
  });
}
