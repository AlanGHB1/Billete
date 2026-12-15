import type { OtpChannel } from '@billete/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchSession, requestCode, revokeSession, verifyCode } from './api';
import { useSessionStore } from './session';

export const authKeys = {
  all: ['auth'] as const,
  session: () => [...authKeys.all, 'session'] as const,
};

/**
 * Quién tiene la sesión abierta, según la API. Si el token ya no vale (caducó, se cerró en otro
 * lado o la API de desarrollo se reinició con la base en memoria), cierra la sesión en el teléfono.
 */
export function useAuthSession() {
  const signedIn = useSessionStore((s) => s.signedIn);
  const signOut = useSessionStore((s) => s.signOut);
  const query = useQuery({
    queryKey: authKeys.session(),
    queryFn: fetchSession,
    enabled: signedIn,
  });
  useEffect(() => {
    if (signedIn && query.data === null) void signOut();
  }, [signedIn, query.data, signOut]);
  return query;
}

/** «Mandarme el código». */
export function useRequestCode() {
  return useMutation({
    mutationFn: ({ phoneE164, channel }: { phoneE164: string; channel: OtpChannel }) =>
      requestCode(phoneE164, channel),
  });
}

/** «Continuar» en Crear cuenta y «Entrar»: verifica el código y guarda la sesión. */
export function useVerifyCode() {
  const signIn = useSessionStore((s) => s.signIn);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verifyCode,
    onSuccess: async (token) => {
      queryClient.removeQueries({ queryKey: authKeys.all });
      await signIn(token);
    },
  });
}

/**
 * Cerrar sesión: anula el token en el servidor y lo borra del teléfono. Sin conexión, se cierra
 * igual en el teléfono (el token deja de existir aquí); el servidor lo dará por vencido.
 */
export function useSignOut() {
  const signOut = useSessionStore((s) => s.signOut);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      try {
        await revokeSession();
      } catch {
        // Sin conexión o con la API caída: se sigue y se cierra en el teléfono.
      }
    },
    onSettled: async () => {
      await signOut();
      queryClient.clear();
    },
  });
}
