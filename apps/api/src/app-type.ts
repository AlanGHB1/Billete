/**
 * Tipo de la API para el cliente tipado (`hono/client`) de la app y el panel (CLAUDE.md §11):
 *
 *   import type { AppType } from '@billete/api/app-type';
 *   const api = hc<AppType>(process.env.EXPO_PUBLIC_API_URL);
 *
 * Solo exporta tipos: nada del servidor llega al cliente.
 */
export type { App as AppType } from './app';
