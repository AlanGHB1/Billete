import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DEV_ENCRYPTION_KEY, createCipher } from './crypto';
import { maskEmail, maskTail } from './mask';

describe('createCipher (AES-256-GCM)', () => {
  const cipher = createCipher(DEV_ENCRYPTION_KEY);

  it('cifra y descifra; el texto guardado no contiene el dato', () => {
    const stored = cipher.encrypt('maria.gonzalez@gmail.com');
    expect(stored).toMatch(/^v1\./);
    expect(stored).not.toContain('maria');
    expect(cipher.decrypt(stored)).toBe('maria.gonzalez@gmail.com');
  });

  it('el mismo dato cifrado dos veces da textos distintos (IV aleatorio)', () => {
    expect(cipher.encrypt('V-27.418.553')).not.toBe(cipher.encrypt('V-27.418.553'));
  });

  it('falla si alguien cambia el texto cifrado o se usa otra clave', () => {
    const stored = cipher.encrypt('Av. Francisco de Miranda');
    const parts = stored.split('.');
    const body = Buffer.from(parts[3] ?? '', 'base64url');
    body[0] = (body[0] ?? 0) ^ 1;
    parts[3] = body.toString('base64url');
    expect(() => cipher.decrypt(parts.join('.'))).toThrow();

    const other = createCipher(randomBytes(32).toString('base64'));
    expect(() => other.decrypt(stored)).toThrow();
  });

  it('rechaza claves que no son de 32 bytes y formatos desconocidos', () => {
    expect(() => createCipher(Buffer.alloc(16).toString('base64'))).toThrow();
    expect(() => cipher.decrypt('texto-en-claro')).toThrow(/Formato/);
  });
});

describe('enmascarado', () => {
  it('correo: primera letra y dominio', () => {
    expect(maskEmail('maria.gonzalez@gmail.com')).toBe('m•••@gmail.com');
  });

  it('números: solo los últimos dígitos', () => {
    expect(maskTail('382914557')).toBe('•••••4557');
    expect(maskTail('V-27.418.553', 3)).toBe('•••••553');
  });

  it('un dato corto no queda a la vista', () => {
    expect(maskTail('12')).toBe('•••');
    expect(maskTail('123')).toBe('•••3');
  });
});
