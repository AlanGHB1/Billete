import { create } from 'zustand';
import { deleteSessionToken, readSessionToken, saveSessionToken } from '../../lib/secureStorage';

interface SessionState {
  /**
   * Hay un token guardado en el teléfono. Si todavía vale lo decide la API (CLAUDE.md §0.3):
   * `useAuthSession` lo comprueba y, si ya no vale, cierra la sesión aquí.
   */
  signedIn: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

/** Sesión en el teléfono. Se sabe al instante al abrir la app: sin pantalla de espera. */
export const useSessionStore = create<SessionState>((set) => ({
  signedIn: readSessionToken() !== null,
  signIn: async (token) => {
    await saveSessionToken(token);
    set({ signedIn: true });
  },
  signOut: async () => {
    await deleteSessionToken();
    set({ signedIn: false });
  },
}));
