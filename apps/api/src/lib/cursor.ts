import { AppError } from '@billete/shared';
import type { z } from 'zod';

/**
 * Cursores de paginación (CLAUDE.md §4: `?cursor=&limit=`, nunca `offset`). Para la app son un
 * texto opaco: aquí se arman con la posición del último elemento (en JSON y base64url) y se
 * validan con un esquema al leerlos. Un cursor roto o ajeno responde `VALIDATION_ERROR`.
 */
export function encodeCursor(position: unknown): string {
  return Buffer.from(JSON.stringify(position)).toString('base64url');
}

export function decodeCursor<T extends z.ZodType>(cursor: string, schema: T): z.infer<T> {
  let raw: unknown;
  try {
    raw = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new AppError('VALIDATION_ERROR', 'Datos inválidos en: cursor');
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', 'Datos inválidos en: cursor');
  return parsed.data;
}

/** Corta la página: pide `limit + 1` filas y, si sobra una, hay más. */
export function paginate<Row, Item>(
  rows: Row[],
  limit: number,
  toItem: (row: Row) => Item,
  toCursor: (row: Row) => unknown,
): { items: Item[]; nextCursor: string | null } {
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page.map(toItem),
    nextCursor: rows.length > limit && last !== undefined ? encodeCursor(toCursor(last)) : null,
  };
}
