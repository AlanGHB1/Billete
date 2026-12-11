import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * Cifrado a nivel de aplicación para datos sensibles (CLAUDE.md §13): documento, dirección,
 * destinos de cobro y tokens OAuth. AES-256-GCM con la clave de `ENCRYPTION_KEY`.
 *
 * Formato guardado en las columnas `*_enc`: `v1.<iv>.<tag>.<texto cifrado>` (base64url).
 * - `v1` es la versión de la clave: para rotarla se agrega `v2`, se descifra con la que diga el
 *   prefijo y se recifra en un job (pendiente, docs/modelo-datos.md).
 * - IV aleatorio de 12 bytes por valor: el mismo dato cifrado dos veces da textos distintos.
 * - GCM autentica: si alguien cambia un byte, descifrar falla en vez de devolver basura.
 *
 * Nunca se registra el valor en claro ni la clave.
 */

/**
 * Clave fija **solo para desarrollo y tests** (sin `.env` la API arranca igual en local).
 * En producción `ENCRYPTION_KEY` es obligatoria (`env.ts`). Es pública: no protege nada real.
 */
export const DEV_ENCRYPTION_KEY = Buffer.from('billete-dev-key-no-usar-en-prod!', 'utf8').toString(
  'base64',
);

const VERSION = 'v1';
const IV_BYTES = 12;

export interface Cipher {
  encrypt(plain: string): string;
  decrypt(stored: string): string;
}

export function createCipher(keyBase64: string): Cipher {
  const key = Buffer.from(keyBase64, 'base64');
  if (key.length !== 32) throw new Error('La clave de cifrado debe tener 32 bytes');

  return {
    encrypt(plain) {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
      const tag = cipher.getAuthTag();
      return [VERSION, iv, tag, body]
        .map((part) => (typeof part === 'string' ? part : part.toString('base64url')))
        .join('.');
    },
    decrypt(stored) {
      const [version, iv, tag, body, ...rest] = stored.split('.');
      if (version !== VERSION || !iv || !tag || body === undefined || rest.length > 0) {
        throw new Error('Formato de dato cifrado desconocido');
      }
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
      decipher.setAuthTag(Buffer.from(tag, 'base64url'));
      return Buffer.concat([
        decipher.update(Buffer.from(body, 'base64url')),
        decipher.final(),
      ]).toString('utf8');
    },
  };
}
