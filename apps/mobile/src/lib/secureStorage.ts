import * as SecureStore from 'expo-secure-store';

/**
 * Token de sesión en el almacenamiento seguro del teléfono (Keychain en iPhone, Keystore en
 * Android), nunca en AsyncStorage (CLAUDE.md §4). Es lo único que la app guarda de la sesión.
 */
const SESSION_TOKEN_KEY = 'billete.session-token';

/** Copia en memoria: se lee del teléfono una sola vez. `undefined`: aún no se leyó. */
let cached: string | null | undefined;

/**
 * El token guardado, o `null`. Es síncrono a propósito: al abrir, la app sabe si hay sesión sin
 * pasar por una pantalla de espera.
 */
export function readSessionToken(): string | null {
  if (cached === undefined) {
    try {
      cached = SecureStore.getItem(SESSION_TOKEN_KEY);
    } catch {
      // Si el almacenamiento falla (raro, en algunos Android), se entra de nuevo.
      cached = null;
    }
  }
  return cached;
}

export async function saveSessionToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(SESSION_TOKEN_KEY, token);
  cached = token;
}

export async function deleteSessionToken(): Promise<void> {
  cached = null;
  await SecureStore.deleteItemAsync(SESSION_TOKEN_KEY);
}
