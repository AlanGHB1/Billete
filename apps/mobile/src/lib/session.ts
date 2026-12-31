import { create } from 'zustand';
import { clearSessionToken, readSessionToken, saveSessionToken } from './session-store';

/** Token que usa el modo demo: no vale en ninguna API real. */
export const DEMO_TOKEN = 'demo';

export type SessionStatus = 'loading' | 'signedIn' | 'signedOut';

interface SessionState {
  status: SessionStatus;
  token: string | null;
  /** Lee el token guardado al abrir la app. */
  hydrate: () => Promise<void>;
  /** Guarda el token nuevo (al entrar o cuando la API lo renueva con `set-auth-token`). */
  setToken: (token: string) => Promise<void>;
  /** Olvida la sesión en el teléfono. Anularla en el servidor lo hace `signOut` de auth. */
  clear: () => Promise<void>;
}

/**
 * Sesión de la persona. El token vive cifrado en `expo-secure-store`; aquí solo se guarda una
 * copia en memoria para mandarlo en cada petición (`Authorization: Bearer`, CLAUDE.md §7).
 */
export const useSession = create<SessionState>((set, get) => ({
  status: 'loading',
  token: null,
  hydrate: async () => {
    if (get().status !== 'loading') return;
    const token = await readSessionToken();
    set({ token, status: token ? 'signedIn' : 'signedOut' });
  },
  setToken: async (token) => {
    set({ token, status: 'signedIn' });
    await saveSessionToken(token);
  },
  clear: async () => {
    set({ token: null, status: 'signedOut' });
    await clearSessionToken();
  },
}));

/** Para leer la sesión fuera de React (cliente de la API). */
export const getSessionToken = () => useSession.getState().token;
