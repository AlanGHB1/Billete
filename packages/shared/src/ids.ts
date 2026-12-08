import { z } from 'zod';

/** IDs: UUID v7 (ordenables por fecha). CLAUDE.md §4. */
export const idSchema = z.uuid({ version: 'v7' });
