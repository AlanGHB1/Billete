import * as SecureStore from 'expo-secure-store';

/**
 * Preferencias de la persona guardadas en el teléfono (Perfil › Tema y Tamaño de letra).
 *
 * Van en `expo-secure-store`, como la sesión (CLAUDE.md §4: nada en AsyncStorage). No son datos
 * secretos, pero así no hace falta otra librería. Se leen **sin esperar** (`getItem`) al abrir la
 * app: el primer dibujo ya sale con el tema elegido, sin parpadeo.
 *
 * Cuando exista `PATCH /v1/me` con `themePref` y `fontScalePref` (columnas de `users`), se
 * sincronizarán con la cuenta; este guardado local seguirá siendo lo que se ve al abrir.
 */
export const THEME_KEY = 'billete.theme';
export const FONT_SCALE_KEY = 'billete.fontScale';

/** Lee una preferencia guardada; si no hay o no es válida, devuelve `fallback`. */
export function readPreference<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  try {
    const value = SecureStore.getItem(key);
    return allowed.find((option) => option === value) ?? fallback;
  } catch {
    // Almacén no disponible (web, simulador raro): se usa el valor por defecto.
    return fallback;
  }
}

/** Guarda una preferencia. Si falla, la elección sigue valiendo mientras la app esté abierta. */
export function savePreference(key: string, value: string): void {
  SecureStore.setItemAsync(key, value).catch(() => undefined);
}
