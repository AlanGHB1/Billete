import type { SocialPlatform, VideoLink } from '@billete/shared';
import { createHash } from 'node:crypto';

/**
 * Redes sociales (CLAUDE.md §10.1): conectar la cuenta por OAuth y encontrar el video del link
 * entre los videos de esa cuenta.
 *
 * **Real (pendiente):**
 * - TikTok: Login Kit (OAuth 2.0) con `user.info.basic`, `user.info.stats` y `video.list`.
 *   `POST https://open.tiktokapis.com/v2/oauth/token/` cambia el `code` por los tokens;
 *   `POST /v2/video/list/` (paginado) y `/v2/video/query/` dan los videos con `id`,
 *   `create_time`, `share_url`, `title`, `video_description`, `duration` y `cover_image_url`.
 *   Necesita la app aprobada por TikTok (CLAUDE.md §18). Los links cortos (`vm.tiktok.com`) se
 *   resuelven siguiendo la redirección.
 * - Instagram: solo cuentas profesionales, con la API de Instagram (más adelante).
 *
 * Hoy solo existe el **falso**, sin red. Producción no arranca con él (`SOCIAL_PROVIDER`).
 */

export interface SocialTokens {
  accessToken: string;
  refreshToken: string | null;
  /** ISO 8601. */
  expiresAt: string | null;
}

export interface SocialProfile {
  /** Id de la cuenta en la red (`open_id` en TikTok). */
  externalId: string;
  /** «@maria.clips». */
  handle: string;
  followerCount: number | null;
}

export interface SocialVideo {
  externalVideoId: string;
  title: string | null;
  description: string | null;
  coverImageUrl: string | null;
  durationSeconds: number | null;
  publishedAt: Date;
}

export interface SocialProvider {
  platform: SocialPlatform;
  /** Cambia el código del login por los tokens y el perfil. `null` si el código no vale. */
  connect(input: {
    code: string;
    redirectUri?: string;
  }): Promise<{ profile: SocialProfile; tokens: SocialTokens } | null>;
  /**
   * Busca el video del link **entre los videos de la cuenta**. `null` si no es de esa cuenta (o
   * no existe): así sabemos que el video es suyo.
   */
  findVideo(input: {
    account: { externalId: string; tokens: SocialTokens | null };
    link: VideoLink;
  }): Promise<SocialVideo | null>;
}

export type SocialProviders = Record<SocialPlatform, SocialProvider>;

/** Código que el proveedor falso rechaza siempre (para probar `SOCIAL_AUTH_FAILED`). */
export const FAKE_SOCIAL_INVALID_CODE = 'invalid';

const FAKE_HANDLE = /^[a-z0-9._]{2,24}$/;

export interface FakeSocialOptions {
  now?: () => Date;
  /** Seguidores de las cuentas que conecta. Por defecto `null` (la red no lo dijo). */
  followerCount?: number | null;
  /**
   * Qué responde al buscar un video. Por defecto lo encuentra siempre, publicado en este momento.
   * Los tests lo cambian para probar `SUBMISSION_VIDEO_NOT_FOUND` o `SUBMISSION_VIDEO_TOO_OLD`.
   */
  findVideo?: (link: VideoLink, account: { externalId: string }) => SocialVideo | null;
}

/**
 * Proveedor **falso**, sin red, para desarrollo y tests. En el login falso, el `code` es el
 * nombre de usuario: `code: "maria.clips"` conecta `@maria.clips`. Con `"invalid"` falla.
 */
export function createFakeSocialProvider(
  platform: SocialPlatform,
  options: FakeSocialOptions = {},
): SocialProvider {
  const now = options.now ?? (() => new Date());
  return {
    platform,
    connect({ code }) {
      if (code === FAKE_SOCIAL_INVALID_CODE) return Promise.resolve(null);
      const name = code.toLowerCase();
      const digest = createHash('sha256').update(`${platform}:${name}`).digest('hex');
      return Promise.resolve({
        profile: {
          externalId: `fake-${platform}-${digest.slice(0, 16)}`,
          handle: `@${FAKE_HANDLE.test(name) ? name : `creador.${digest.slice(0, 6)}`}`,
          followerCount: options.followerCount ?? null,
        },
        tokens: {
          accessToken: `fake-access-${digest.slice(16, 32)}`,
          refreshToken: null,
          expiresAt: null,
        },
      });
    },
    findVideo({ account, link }) {
      if (options.findVideo) return Promise.resolve(options.findVideo(link, account));
      const externalVideoId = link.videoId ?? `short-${link.shortCode ?? 'sin-codigo'}`;
      return Promise.resolve({
        externalVideoId,
        title: null,
        description: null,
        coverImageUrl: null,
        durationSeconds: 30,
        publishedAt: now(),
      });
    },
  };
}

export function createFakeSocialProviders(options: FakeSocialOptions = {}): SocialProviders {
  return {
    tiktok: createFakeSocialProvider('tiktok', options),
    instagram: createFakeSocialProvider('instagram', options),
  };
}
