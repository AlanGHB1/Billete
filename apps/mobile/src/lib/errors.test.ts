import { describe, expect, it } from '@jest/globals';
import { ERROR_CODES, ERRORS } from '@billete/shared';
import errors from '../../locales/es/errors.json';

describe('locales/es/errors.json', () => {
  it('tiene un texto para cada código de error de la API', () => {
    for (const code of ERROR_CODES) {
      const key = ERRORS[code].userMessageKey.replace('errors:', '');
      expect(errors).toHaveProperty(key);
    }
  });
});
