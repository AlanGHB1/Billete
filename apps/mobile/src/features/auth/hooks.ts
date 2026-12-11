import { useMutation } from '@tanstack/react-query';
import { useSession } from '../../lib/session';
import { sendOtp, signOut, verifyOtp } from './api';

export const useSendOtp = () => useMutation({ mutationFn: sendOtp });

export const useVerifyOtp = () => useMutation({ mutationFn: verifyOtp });

export const useSignOut = () => useMutation({ mutationFn: signOut });

/** `loading` mientras se lee el token guardado; luego `signedIn` o `signedOut`. */
export const useSessionStatus = () => useSession((s) => s.status);
