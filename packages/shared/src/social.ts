import { z } from 'zod';
import { socialAccountStatusSchema, socialPlatformSchema } from './enums';
import { idSchema } from './ids';

/**
 * Redes conectadas (S4b «Conecta tu TikTok o Instagram», S4c «Redes conectadas», S6c «Mis
 * redes»). La conexión es por OAuth (TikTok Login Kit): la app abre el login de la red, recibe un
 * `code` y lo manda a la API, que lo cambia por los tokens. **Los tokens nunca salen de la API.**
 */

const isoDateTimeSchema = z.iso.datetime();

/** `POST /v1/me/social-accounts` (con `Idempotency-Key`). */
export const socialAccountConnectSchema = z.object({
  platform: socialPlatformSchema,
  /** Código de autorización que devuelve el login de la red. */
  code: z.string().trim().min(1).max(512),
  /** La misma `redirect_uri` que usó la app al abrir el login (OAuth la exige). */
  redirectUri: z.string().max(512).optional(),
});
export type SocialAccountConnect = z.infer<typeof socialAccountConnectSchema>;

export const socialAccountSchema = z.object({
  id: idSchema,
  platform: socialPlatformSchema,
  /** «@maria.clips». */
  handle: z.string(),
  /** `active`: conectada. `expired`: hay que volver a conectarla. */
  status: socialAccountStatusSchema.exclude(['revoked']),
  followerCount: z.int().nonnegative().nullable(),
  connectedAt: isoDateTimeSchema,
});
export type SocialAccount = z.infer<typeof socialAccountSchema>;

/** `GET /v1/me/social-accounts`: las conectadas (las desconectadas no salen). */
export const socialAccountListSchema = z.object({ items: z.array(socialAccountSchema) });
export type SocialAccountList = z.infer<typeof socialAccountListSchema>;

/** `DELETE /v1/me/social-accounts/:platform` («Desconectar TikTok», S6c). */
export const socialPlatformParamSchema = z.object({ platform: socialPlatformSchema });
