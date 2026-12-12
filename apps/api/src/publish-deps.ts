import { createCipher, DEV_ENCRYPTION_KEY, type Cipher } from './lib/crypto';
import { createFakeSocialProviders, type SocialProviders } from './providers/social';

/** Lo que necesitan los módulos de Publicar (redes conectadas, videos y revisión). */
export interface PublishDeps {
  /** Cifra los tokens OAuth de las redes (`ENCRYPTION_KEY`, la misma que el dinero). */
  cipher: Cipher;
  social: SocialProviders;
  /** Reloj inyectable para los tests y la foto de demo. */
  now: () => Date;
}

/**
 * Dependencias de desarrollo: clave de cifrado fija y redes **falsas, sin red**. Producción no
 * arranca con las falsas (`SOCIAL_PROVIDER`, `env.ts`).
 */
export function createDevPublishDeps(overrides: Partial<PublishDeps> = {}): PublishDeps {
  const now = overrides.now ?? (() => new Date());
  return {
    cipher: createCipher(DEV_ENCRYPTION_KEY),
    social: createFakeSocialProviders({ now }),
    now,
    ...overrides,
  };
}
