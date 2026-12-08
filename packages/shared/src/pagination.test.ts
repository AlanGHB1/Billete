import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { idSchema } from './ids';
import { paginatedSchema, paginationQuerySchema } from './pagination';

describe('paginationQuerySchema', () => {
  it('convierte limit desde el query string y usa 20 por defecto', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ limit: 20 });
    expect(paginationQuerySchema.parse({ cursor: 'abc', limit: '50' })).toEqual({
      cursor: 'abc',
      limit: 50,
    });
  });

  it.each(['0', '101', '2.5', 'diez'])('rechaza limit=%s', (limit) => {
    expect(paginationQuerySchema.safeParse({ limit }).success).toBe(false);
  });
});

describe('paginatedSchema', () => {
  it('valida { items, nextCursor }', () => {
    const schema = paginatedSchema(z.object({ id: z.string() }));
    expect(schema.safeParse({ items: [{ id: 'a' }], nextCursor: null }).success).toBe(true);
    expect(schema.safeParse({ items: [{ id: 1 }], nextCursor: null }).success).toBe(false);
  });
});

describe('idSchema', () => {
  it('acepta UUID v7 y rechaza otras versiones', () => {
    expect(idSchema.safeParse('01936f3e-2b7c-7c3a-8f2e-5b1d4c6a7e90').success).toBe(true);
    expect(idSchema.safeParse('9b2f6d1e-3c4a-4b5d-8e6f-7a8b9c0d1e2f').success).toBe(false); // v4
    expect(idSchema.safeParse('no-es-un-uuid').success).toBe(false);
  });
});
