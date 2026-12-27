import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Clave del token de sesión en el almacén cifrado del teléfono (CLAUDE.md §4: nunca AsyncStorage). */
export const SESSION_KEY = 'billete.session';

export async function readSessionToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(SESSION_KEY);
  } catch {
    // Almacén no disponible (web, simulador raro): se sigue sin sesión guardada.
    return null;
  }
}

export async function saveSessionToken(token: string): Promise<void> {
  // En la web (solo vista previa de pantallas) no hay almacén cifrado: la sesión vive en memoria.
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(SESSION_KEY, token);
}

export async function clearSessionToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Si no se pudo borrar, la sesión igual se olvida en memoria.
  }
}
