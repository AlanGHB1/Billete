/**
 * Dirección de la API. Sale de `EXPO_PUBLIC_API_URL` (no es un secreto: viaja dentro de la app).
 *
 * Sin ella la app funciona en **modo demo**: lee las respuestas de la foto
 * `src/lib/demo/snapshot.json` (generada con `pnpm --filter api demo:snapshot` sobre el seed
 * demo) y simula lo que cambia datos. Así se puede ver en Expo Go sin servidor.
 */
const rawUrl = process.env.EXPO_PUBLIC_API_URL?.trim() ?? '';

export const API_URL = rawUrl.replace(/\/+$/, '');

export function isDemoMode(): boolean {
  return API_URL === '';
}
