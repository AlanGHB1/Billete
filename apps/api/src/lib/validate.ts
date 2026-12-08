import { AppError } from '@billete/shared';
import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { ZodType } from 'zod';

/**
 * `zValidator` con nuestra forma de error: si los datos no pasan el esquema de
 * `@billete/shared`, responde `VALIDATION_ERROR` (400) sin devolver lo que mandó la persona.
 *
 *   route.post('/', validate('json', submissionCreateSchema), (c) => { const body = c.req.valid('json') … })
 */
export function validate<Target extends keyof ValidationTargets, Schema extends ZodType>(
  target: Target,
  schema: Schema,
) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      const fields = [
        ...new Set(result.error.issues.map((issue) => issue.path.join('.') || target)),
      ];
      throw new AppError('VALIDATION_ERROR', `Datos inválidos en: ${fields.join(', ')}`);
    }
  });
}
