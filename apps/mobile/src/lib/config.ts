import Constants from 'expo-constants';

/** Puerto de la API en desarrollo (`pnpm --filter api dev`). */
export const DEV_API_PORT = 3000;

/**
 * Dirección de la API (idea de Alan, con el modo demo como punto de partida):
 * - sin `EXPO_PUBLIC_API_URL`: **modo demo** (`''`). La app lee la foto
 *   `src/lib/demo/snapshot.json` (generada con `pnpm --filter api demo:snapshot` sobre el seed
 *   demo) y simula lo que cambia datos. Así se ve en Expo Go sin servidor.
 * - `EXPO_PUBLIC_API_URL=auto` (solo en desarrollo): la misma computadora que sirve la app en
 *   Expo Go, en el puerto 3000. Con `--tunnel` no sirve (Expo da una dirección pública que no
 *   llega a la API): entonces se queda en demo y hace falta la dirección del túnel de la API.
 * - cualquier otra dirección: esa (producción, o el túnel de la API).
 *
 * No es un secreto: viaja dentro de la app.
 */
export function resolveApiUrl({
  envUrl,
  hostUri,
  isDev,
}: {
  envUrl?: string;
  hostUri?: string | null;
  isDev: boolean;
}): string {
  const value = envUrl?.trim() ?? '';
  if (value !== 'auto') return value.replace(/\/+$/, '');
  if (!isDev || !hostUri) return '';
  const host = hostUri.split(':')[0];
  if (!host || host.endsWith('.exp.direct')) return '';
  return `http://${host}:${DEV_API_PORT}`;
}

export const API_URL = resolveApiUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  hostUri: Constants.expoConfig?.hostUri,
  isDev: __DEV__,
});

export function isDemoMode(): boolean {
  return API_URL === '';
}

export type AppMode = 'live' | 'demo' | 'blocked';

/**
 * El modo demo (María, datos de la foto, cualquier código vale) solo existe en desarrollo o si se
 * pide a propósito con `EXPO_PUBLIC_DEMO=1` (vista previa web, demos internas). Una app publicada
 * sin dirección de la API queda **bloqueada**: nunca debe hacerse pasar por la de verdad.
 */
export function resolveAppMode({
  apiUrl,
  isDev,
  demoFlag,
}: {
  apiUrl: string;
  isDev: boolean;
  demoFlag?: string;
}): AppMode {
  if (apiUrl !== '') return 'live';
  return isDev || demoFlag === '1' ? 'demo' : 'blocked';
}

export const APP_MODE = resolveAppMode({
  apiUrl: API_URL,
  isDev: __DEV__,
  demoFlag: process.env.EXPO_PUBLIC_DEMO,
});
