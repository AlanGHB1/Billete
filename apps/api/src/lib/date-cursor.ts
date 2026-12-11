import { AppError } from '@billete/shared';

/**
 * Cursor de las listas ordenadas por fecha (más nuevo primero) con desempate por id
 * (CLAUDE.md §4: nunca `offset`). Es opaco para la app: base64url de `fecha|id`.
 */
export interface CursorPosition {
  createdAt: Date;
  id: string;
}

export function encodeCursor(position: CursorPosition): string {
  return Buffer.from(`${position.createdAt.toISOString()}|${position.id}`, 'utf8').toString(
    'base64url',
  );
}

export function decodeCursor(cursor: string | undefined): CursorPosition | undefined {
  if (!cursor) return undefined;
  const [date, id, ...rest] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  const createdAt = new Date(date ?? '');
  if (!id || rest.length > 0 || Number.isNaN(createdAt.getTime()) || !/^[0-9a-f-]{36}$/.test(id)) {
    throw new AppError('VALIDATION_ERROR', 'Cursor inválido');
  }
  return { createdAt, id };
}

/** Pide `limit + 1` filas: si llegan todas, hay otra página y el cursor es la última mostrada. */
export function pageOf<Row extends CursorPosition, Item>(
  rows: readonly Row[],
  limit: number,
  toItem: (row: Row) => Item,
): { items: Item[]; nextCursor: string | null } {
  const visible = rows.slice(0, limit);
  const last = visible.at(-1);
  return {
    items: visible.map(toItem),
    nextCursor: rows.length > limit && last ? encodeCursor(last) : null,
  };
}
