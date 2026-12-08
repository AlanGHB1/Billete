import { z } from 'zod';

/**
 * Paginación por cursor (`?cursor=&limit=`). Nunca `offset` en listas largas (CLAUDE.md §4).
 * Llega como query string, por eso `limit` se convierte a número.
 */
export const paginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Respuesta de una lista: `{ items, nextCursor }` (CLAUDE.md §11). `nextCursor: null` = no hay más. */
export function paginatedSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
  });
}
