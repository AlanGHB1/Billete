import { createHmac } from 'node:crypto';
import {
  accounts,
  countries,
  otpRequests,
  rateLimits,
  sessions,
  users,
  verifications,
  type Database,
} from '@billete/db';
import {
  CURRENT_TERMS_VERSION,
  ERRORS,
  OTP_LENGTH,
  countryCodeSchema,
  otpChannelSchema,
  personNameSchema,
  phoneE164Schema,
  type ErrorCode,
} from '@billete/shared';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware, getIP } from 'better-auth/api';
import { bearer } from 'better-auth/plugins/bearer';
import { phoneNumber } from 'better-auth/plugins/phone-number';
import { and, desc, eq, gt } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import type { OtpSender } from './otp-sender';

/** Límites del login (CLAUDE.md §7 y Alan, preguntas 10 y 11). */
export const AUTH_LIMITS = {
  /** La sesión dura 60 días y se renueva sola si se usa al menos una vez al día. */
  sessionDays: 60,
  sessionRefreshDays: 1,
  codeExpiresSeconds: 300,
  codeAttempts: 5,
  resendSeconds: 30,
  codesPerPhonePerHour: 5,
  codesPerIpPerHour: 20,
} as const;

/** Por dónde se manda el código: `whatsapp` o `sms`. Better Auth no deja campos extra en el cuerpo. */
export const OTP_CHANNEL_HEADER = 'x-otp-channel';
/** `login` desde «Entrar» (R2b): si el número no tiene cuenta, no se crea (NEEDS_SIGN_UP). */
export const AUTH_INTENT_HEADER = 'x-auth-intent';

const SEND_OTP_PATH = '/phone-number/send-otp';
const VERIFY_PATH = '/phone-number/verify';
const HOUR_MS = 3_600_000;
const DAY_SECONDS = 86_400;

export interface CreateAuthOptions {
  db: Database;
  otpSender: OtpSender;
  /** `BETTER_AUTH_SECRET`: firma los tokens y sirve de clave para los hashes. ≥ 32 caracteres. */
  secret: string;
  /** `BETTER_AUTH_URL`: dirección pública de la API. */
  baseURL: string;
  /** En desarrollo acepta además las direcciones `exp://` de Expo Go. */
  isProduction: boolean;
}

/** Error con nuestro código, en la forma que entiende Better Auth. */
function authError(code: ErrorCode, message?: string, headers?: Record<string, string>) {
  return new APIError(ERRORS[code].httpStatus, { code, message: message ?? code }, headers);
}

/**
 * Login de Billete con Better Auth: teléfono + código de 6 dígitos por WhatsApp o SMS, sesión de
 * 60 días por `Authorization: Bearer`. Lo usan la API y, en la fase 5, el panel.
 */
export function createAuth({ db, otpSender, secret, baseURL, isProduction }: CreateAuthOptions) {
  /** HMAC con el secreto: el mismo número da el mismo hash, pero no se puede revertir. */
  const hash = (value: string) => createHmac('sha256', secret).update(value).digest('hex');

  return betterAuth({
    appName: 'Billete',
    basePath: '/api/auth',
    baseURL,
    secret,
    trustedOrigins: isProduction ? ['billete://'] : ['billete://', 'exp://'],
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { users, sessions, accounts, verifications, rateLimits },
    }),
    // Sin contraseñas: solo teléfono (y Apple/Google en la tarea 8).
    emailAndPassword: { enabled: false },
    user: {
      modelName: 'users',
      additionalFields: {
        // Llegan en el cuerpo de `verify` al crear la cuenta; el gancho de abajo los valida.
        firstName: { type: 'string', required: false, input: true },
        lastName: { type: 'string', required: false, input: true },
        countryCode: { type: 'string', required: false, input: true },
        isAdultConfirmed: { type: 'boolean', required: false, input: true },
        termsVersionAccepted: { type: 'string', required: false, input: true },
        termsAcceptedAt: { type: 'date', required: false, input: false },
      },
    },
    session: {
      modelName: 'sessions',
      expiresIn: AUTH_LIMITS.sessionDays * DAY_SECONDS,
      updateAge: AUTH_LIMITS.sessionRefreshDays * DAY_SECONDS,
    },
    account: { modelName: 'accounts' },
    verification: { modelName: 'verifications' },
    rateLimit: {
      enabled: true,
      storage: 'database',
      modelName: 'rateLimits',
      customRules: {
        [SEND_OTP_PATH]: { window: 3600, max: AUTH_LIMITS.codesPerIpPerHour },
      },
    },
    advanced: {
      // Mismos IDs que el resto de la base (UUID v7, `packages/db/schema/_columns.ts`).
      database: { generateId: () => uuidv7() },
      ipAddress: { ipAddressHeaders: ['x-forwarded-for'] },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== SEND_OTP_PATH) return;

        const channel = otpChannelSchema.safeParse(ctx.headers?.get(OTP_CHANNEL_HEADER));
        if (!channel.success) throw authError('VALIDATION_ERROR', `Falta ${OTP_CHANNEL_HEADER}`);
        const phone = phoneE164Schema.safeParse(
          (ctx.body as { phoneNumber?: unknown } | undefined)?.phoneNumber,
        );
        if (!phone.success) throw authError('VALIDATION_ERROR', 'Teléfono inválido');

        // Límite por número (Better Auth solo cuenta por IP) y espera entre envíos.
        const phoneHash = hash(phone.data);
        const now = Date.now();
        const recent = await db
          .select({ createdAt: otpRequests.createdAt })
          .from(otpRequests)
          .where(
            and(
              eq(otpRequests.phoneHash, phoneHash),
              gt(otpRequests.createdAt, new Date(now - HOUR_MS)),
            ),
          )
          .orderBy(desc(otpRequests.createdAt));
        const last = recent[0]?.createdAt.getTime();
        if (last !== undefined && now - last < AUTH_LIMITS.resendSeconds * 1000) {
          const wait = Math.ceil((last + AUTH_LIMITS.resendSeconds * 1000 - now) / 1000);
          throw authError('OTP_RESEND_TOO_SOON', undefined, { 'Retry-After': String(wait) });
        }
        if (recent.length >= AUTH_LIMITS.codesPerPhonePerHour) {
          const oldest = recent[recent.length - 1]!.createdAt.getTime();
          const wait = Math.ceil((oldest + HOUR_MS - now) / 1000);
          throw authError('RATE_LIMITED', 'Límite de códigos por número', {
            'Retry-After': String(wait),
          });
        }

        const ip = ctx.request ? getIP(ctx.request, ctx.context.options) : null;
        await db.insert(otpRequests).values({
          phoneHash,
          ipHash: ip ? hash(ip) : null,
          channel: channel.data,
        });
      }),
    },
    databaseHooks: {
      user: {
        create: {
          // Último control del servidor antes de crear la cuenta: la app no decide nada.
          before: async (user, ctx) => {
            if (ctx?.path !== VERIFY_PATH) {
              throw authError('FORBIDDEN', 'Por ahora solo se crean cuentas con teléfono');
            }
            // «Entrar» con un número sin cuenta. Solo llega aquí después de acertar el código.
            if (ctx.headers?.get(AUTH_INTENT_HEADER) === 'login') throw authError('NEEDS_SIGN_UP');

            const body = (ctx.body ?? {}) as Record<string, unknown>;
            if (
              body.isAdultConfirmed !== true ||
              body.termsVersionAccepted !== CURRENT_TERMS_VERSION
            ) {
              throw authError('TERMS_NOT_ACCEPTED');
            }
            const firstName = personNameSchema.safeParse(body.firstName);
            const lastName = personNameSchema.safeParse(body.lastName);
            const countryCode = countryCodeSchema.safeParse(body.countryCode);
            if (!firstName.success || !lastName.success || !countryCode.success) {
              throw authError('VALIDATION_ERROR', 'Nombre, apellido o país inválidos');
            }
            const [country] = await db
              .select({ code: countries.code })
              .from(countries)
              .where(and(eq(countries.code, countryCode.data), eq(countries.enabled, true)));
            if (!country) throw authError('COUNTRY_NOT_AVAILABLE');

            return {
              data: {
                ...user,
                // Con teléfono no hay correo (`users.email` es opcional). El tipo de Better Auth
                // lo pide como texto, pero acepta vacío en la base (probado en create-auth.test.ts).
                email: null as unknown as string,
                name: `${firstName.data} ${lastName.data}`,
                firstName: firstName.data,
                lastName: lastName.data,
                countryCode: countryCode.data,
                isAdultConfirmed: true,
                termsVersionAccepted: CURRENT_TERMS_VERSION,
                termsAcceptedAt: new Date(),
              },
            };
          },
        },
      },
    },
    plugins: [
      phoneNumber({
        otpLength: OTP_LENGTH,
        expiresIn: AUTH_LIMITS.codeExpiresSeconds,
        allowedAttempts: AUTH_LIMITS.codeAttempts,
        phoneNumberValidator: (value) => phoneE164Schema.safeParse(value).success,
        // El alta ocurre al acertar el código. El correo y el nombre provisionales los reemplaza
        // el gancho `user.create.before` de arriba (correo vacío y «nombre apellido»).
        signUpOnVerification: {
          getTempEmail: () => '',
          getTempName: () => '',
        },
        sendOTP: async ({ phoneNumber: phoneE164, code }, ctx) => {
          // El canal ya se validó en el gancho `before`.
          const channel = otpChannelSchema.parse(ctx?.headers?.get(OTP_CHANNEL_HEADER));
          await otpSender.send({ phoneE164, code, channel });
        },
        schema: {
          user: { fields: { phoneNumber: 'phoneE164', phoneNumberVerified: 'phoneVerified' } },
        },
      }),
      bearer(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
