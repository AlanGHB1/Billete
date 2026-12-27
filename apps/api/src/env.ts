import { z } from 'zod';

/**
 * Secreto fijo **solo para desarrollo y tests**: sin `.env` la API arranca igual en local.
 * En producción no se usa nunca: allí `BETTER_AUTH_SECRET` es obligatorio (ver abajo).
 */
export const DEV_AUTH_SECRET = 'solo-desarrollo-no-usar-en-produccion-billete';

/** Una base de datos en esta misma computadora. */
const LOCAL_DB_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Variables de entorno de la API, validadas al arrancar. Si falta o sobra algo, la API no
 * arranca y dice **qué variable** falla, nunca su valor.
 * Se irán sumando las de cada fase (proveedores de pago y redes después).
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    /** Postgres (Supabase, pooler). Sin ella, en desarrollo se usa una base en memoria. */
    DATABASE_URL: z.url().optional(),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    /** Dirección pública de la API. En local: `http://localhost:<PORT>`. */
    BETTER_AUTH_URL: z.url().optional(),
    /**
     * Quién manda el código. `console`: lo escribe en la consola; solo con la base en memoria o
     * una base local, y nunca en producción.
     */
    OTP_PROVIDER: z.enum(['console']).default('console'),
    /**
     * Clave de cifrado de los datos sensibles (AES-256-GCM, CLAUDE.md §13): 32 bytes en base64.
     * Sin ella, fuera de producción se usa una clave fija de desarrollo (`lib/crypto.ts`).
     */
    ENCRYPTION_KEY: z
      .string()
      .refine((value) => Buffer.from(value, 'base64').length === 32, '32 bytes en base64')
      .optional(),
    /** Quién paga los retiros. `fake`: proveedores falsos, sin red (solo desarrollo). */
    PAYOUT_PROVIDER: z.enum(['fake']).default('fake'),
    /** Redes sociales (TikTok, Instagram). `fake`: sin red (solo desarrollo; TikTok aún no aprobó la app). */
    SOCIAL_PROVIDER: z.enum(['fake']).default('fake'),
  })
  .superRefine((env, ctx) => {
    // El secreto de desarrollo está en el repositorio (público): nunca con una base de verdad.
    if (env.DATABASE_URL && !env.BETTER_AUTH_SECRET) {
      ctx.addIssue({ code: 'custom', path: ['BETTER_AUTH_SECRET'], message: 'obligatoria' });
    }
    // Con el código en la consola, quien la lea entra con cualquier número. Por eso solo vale con
    // la base en memoria o una de esta computadora, nunca con una compartida (Supabase), sea cual
    // sea NODE_ENV.
    if (
      env.OTP_PROVIDER === 'console' &&
      env.DATABASE_URL &&
      !LOCAL_DB_HOSTS.has(new URL(env.DATABASE_URL).hostname)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['OTP_PROVIDER'],
        message: 'console solo con base local',
      });
    }
    if (env.NODE_ENV !== 'production') return;
    for (const name of [
      'DATABASE_URL',
      'BETTER_AUTH_SECRET',
      'BETTER_AUTH_URL',
      'ENCRYPTION_KEY',
    ] as const) {
      if (!env[name]) ctx.addIssue({ code: 'custom', path: [name], message: 'obligatoria' });
    }
    // Hasta que haya proveedor de WhatsApp/SMS (CLAUDE.md §17), producción no arranca.
    if (env.OTP_PROVIDER === 'console') {
      ctx.addIssue({ code: 'custom', path: ['OTP_PROVIDER'], message: 'no vale en producción' });
    }
    // Hasta conectar PayPal y Binance de verdad (fase 7), producción no arranca con los falsos.
    if (env.PAYOUT_PROVIDER === 'fake') {
      ctx.addIssue({ code: 'custom', path: ['PAYOUT_PROVIDER'], message: 'no vale en producción' });
    }
    // Hasta conectar TikTok de verdad (CLAUDE.md §18), producción no arranca con las redes falsas.
    if (env.SOCIAL_PROVIDER === 'fake') {
      ctx.addIssue({ code: 'custom', path: ['SOCIAL_PROVIDER'], message: 'no vale en producción' });
    }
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
