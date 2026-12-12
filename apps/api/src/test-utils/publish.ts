import { createDevPublishDeps, type PublishDeps } from '../publish-deps';
import { createFakeSocialProviders } from '../providers/social';

/** Id de video que la red falsa de los tests **no** encuentra en la cuenta. */
export const VIDEO_NOT_IN_ACCOUNT = '99999';
/** Id de video que la red falsa de los tests da como publicado en 2020. */
export const VIDEO_PUBLISHED_LONG_AGO = '11111';

/**
 * Dependencias de Publicar para los tests: redes falsas (sin red) que encuentran cualquier video,
 * salvo los dos ids de arriba.
 */
export function createSocialPublishDeps(overrides: Partial<PublishDeps> = {}): PublishDeps {
  const now = overrides.now ?? (() => new Date());
  return createDevPublishDeps({
    now,
    social: createFakeSocialProviders({
      now,
      findVideo: (link) => {
        if (link.videoId === VIDEO_NOT_IN_ACCOUNT) return null;
        return {
          externalVideoId: link.videoId ?? `short-${link.shortCode ?? ''}`,
          title: null,
          description: null,
          coverImageUrl: null,
          durationSeconds: 30,
          publishedAt:
            link.videoId === VIDEO_PUBLISHED_LONG_AGO
              ? new Date('2020-01-01T00:00:00.000Z')
              : now(),
        };
      },
    }),
    ...overrides,
  });
}
