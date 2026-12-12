import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSessionStatus } from '../auth';
import {
  deleteAccount,
  getDeletionCheck,
  getKyc,
  getMe,
  getNotificationSettings,
  getTerms,
  updateMe,
  updateNotificationSettings,
} from './api';
import type { NotificationSettings } from './types';

/** Claves de la caché de Perfil (CLAUDE.md §4). */
export const perfilKeys = {
  all: ['perfil'] as const,
  me: () => [...perfilKeys.all, 'me'] as const,
  terms: () => [...perfilKeys.all, 'terms'] as const,
  kyc: () => [...perfilKeys.all, 'kyc'] as const,
  notificationSettings: () => [...perfilKeys.all, 'notification-settings'] as const,
  deletion: () => [...perfilKeys.all, 'deletion'] as const,
};

/** La persona con sesión. Sin sesión no se pide (Escríbenos también lo usa sin cuenta). */
export function useMe() {
  const status = useSessionStatus();
  return useQuery({ queryKey: perfilKeys.me(), queryFn: getMe, enabled: status === 'signedIn' });
}

export function useUpdateMe() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (me) => client.setQueryData(perfilKeys.me(), me),
  });
}

export const useTerms = () => useQuery({ queryKey: perfilKeys.terms(), queryFn: getTerms });

export const useKyc = () => useQuery({ queryKey: perfilKeys.kyc(), queryFn: getKyc });

export const useNotificationSettings = () =>
  useQuery({ queryKey: perfilKeys.notificationSettings(), queryFn: getNotificationSettings });

/**
 * Interruptores de S6g con actualización optimista (CLAUDE.md §4: solo en cosas sin dinero).
 * Si la API falla, vuelven a como estaban.
 */
export function useUpdateNotificationSettings() {
  const client = useQueryClient();
  const key = perfilKeys.notificationSettings();
  return useMutation({
    mutationFn: updateNotificationSettings,
    onMutate: async (next: NotificationSettings) => {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<NotificationSettings>(key);
      client.setQueryData(key, next);
      return { previous };
    },
    onError: (_error, _next, context) => {
      if (context?.previous) client.setQueryData(key, context.previous);
    },
    onSuccess: (saved) => client.setQueryData(key, saved),
  });
}

export const useDeletionCheck = () =>
  useQuery({ queryKey: perfilKeys.deletion(), queryFn: getDeletionCheck, staleTime: 0 });

export const useDeleteAccount = () => useMutation({ mutationFn: deleteAccount });
