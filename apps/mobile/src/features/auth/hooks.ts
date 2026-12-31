import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { type SessionStatus, useSession } from '../../lib/session';
import { sendOtp, signOut, verifyOtp } from './api';

export const useSendOtp = () => useMutation({ mutationFn: sendOtp });

export const useVerifyOtp = () => useMutation({ mutationFn: verifyOtp });

export const useSignOut = () => useMutation({ mutationFn: signOut });

/** `loading` mientras se lee el token guardado; luego `signedIn` o `signedOut`. */
export const useSessionStatus = () => useSession((s) => s.status);

/**
 * Al cerrar sesión, Stack.Protected cambia la pantalla de la cuenta por la Bienvenida, pero
 * deja otra Bienvenida debajo (la de arranque). Esto deja solo una: «atrás» ya no lleva a
 * una copia de la misma pantalla. Lo usa la raíz (app/_layout).
 */
export function useCollapseStackOnSignOut(status: SessionStatus) {
  const previous = useRef(status);
  useEffect(() => {
    const wasIn = previous.current === 'signedIn';
    previous.current = status;
    if (!wasIn || status !== 'signedOut') return;
    // Después de que Expo Router aplique su cambio de pantalla.
    const timer = setTimeout(() => {
      if (router.canDismiss()) router.dismissAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [status]);
}
