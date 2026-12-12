import type { SocialPlatform } from '@billete/shared';
import { isDemoMode } from '../../lib/config';

/**
 * Inicio de sesión en TikTok o Instagram (S4b «Conectar»). La app abre el login de la red, la red
 * devuelve un `code` y la API lo cambia por los tokens (los tokens nunca llegan a la app).
 *
 * PROVISIONAL: el login real de TikTok (Login Kit) necesita la app aprobada por TikTok, y el de
 * Instagram su API para cuentas profesionales; todavía no hay ninguno (docs/decisiones.md). La API
 * usa un proveedor falso en el que el `code` es el nombre de usuario, así que aquí se manda un
 * código de prueba:
 * - modo demo: `maria.clips`, la usuaria demo del seed;
 * - con API (desarrollo): un usuario de prueba al azar, para no chocar con cuentas de otras personas.
 */
export interface SocialAuthResult {
  code: string;
  redirectUri?: string;
}

export const DEMO_SOCIAL_CODE = 'maria.clips';

export function requestSocialCode(platform: SocialPlatform): Promise<SocialAuthResult> {
  void platform;
  if (isDemoMode()) return Promise.resolve({ code: DEMO_SOCIAL_CODE });
  const suffix = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, '0');
  return Promise.resolve({ code: `prueba.${suffix}` });
}
