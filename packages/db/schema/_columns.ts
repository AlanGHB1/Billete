import { timestamp, uuid } from 'drizzle-orm/pg-core';
import { v7 as uuidv7 } from 'uuid';

/**
 * Columnas comunes. Todas las tablas llevan `id`, `created_at` y `updated_at` (CLAUDE.md §8).
 * Nombres en la base: snake_case explícito. En TypeScript: camelCase.
 */

/** UUID v7 (ordenable por fecha), generado en el servidor. */
export const id = () =>
  uuid('id')
    .primaryKey()
    .$defaultFn(() => uuidv7());

/** Fecha y hora en UTC (`timestamptz`). */
export const tstz = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export const timestamps = () => ({
  createdAt: tstz('created_at').notNull().defaultNow(),
  updatedAt: tstz('updated_at')
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
