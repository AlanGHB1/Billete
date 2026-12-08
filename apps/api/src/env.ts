import { z } from 'zod';

/**
 * Variables de entorno de la API, validadas al arrancar. Si falta o sobra algo, la API no
 * arranca y dice **qué variable** falla, nunca su valor.
 * Se irán sumando las de cada fase (base de datos en la 2, proveedores después).
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  // Las variables vacías del .env («PORT=») cuentan como no definidas.
  const defined = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = envSchema.safeParse(defined);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error(`Variables de entorno inválidas: ${names.join(', ')}`);
  }
  return result.data;
}
