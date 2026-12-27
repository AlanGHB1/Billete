import { z } from 'zod';

/**
 * Códigos de error de la API. La API responde siempre `{ error: { code, message } }`
 * y la app traduce `code` con la clave `userMessageKey` (namespace i18n `errors`).
 *
 * Aquí van los generales. Cada módulo agrega los suyos cuando se construye
 * (ej. `PAYOUT_BELOW_MINIMUM` en la Fase 7).
 */
export const ERRORS = {
  VALIDATION_ERROR: { httpStatus: 400, userMessageKey: 'errors:validation_error' },
  UNAUTHORIZED: { httpStatus: 401, userMessageKey: 'errors:unauthorized' },
  FORBIDDEN: { httpStatus: 403, userMessageKey: 'errors:forbidden' },
  NOT_FOUND: { httpStatus: 404, userMessageKey: 'errors:not_found' },
  CONFLICT: { httpStatus: 409, userMessageKey: 'errors:conflict' },
  /** Transición de estado no permitida por la máquina de estados (`state.ts`). */
  INVALID_TRANSITION: { httpStatus: 409, userMessageKey: 'errors:invalid_transition' },
  /** Falta el header `Idempotency-Key` en un endpoint que mueve dinero o crea cosas. */
  IDEMPOTENCY_KEY_REQUIRED: { httpStatus: 400, userMessageKey: 'errors:idempotency_key_required' },
  /** Misma `Idempotency-Key` con un cuerpo distinto al de la primera vez. */
  IDEMPOTENCY_KEY_MISMATCH: { httpStatus: 422, userMessageKey: 'errors:idempotency_key_mismatch' },
  /** El cuerpo de la petición pasa el límite. Los archivos van a Storage con URL firmada. */
  PAYLOAD_TOO_LARGE: { httpStatus: 413, userMessageKey: 'errors:payload_too_large' },
  // Login con teléfono (Fase 2, CLAUDE.md §7).
  /** El código no coincide. No dice si el número tiene cuenta. */
  OTP_INVALID: { httpStatus: 400, userMessageKey: 'errors:otp_invalid' },
  /** Pasaron los 5 minutos del código. */
  OTP_EXPIRED: { httpStatus: 400, userMessageKey: 'errors:otp_expired' },
  /** 5 intentos fallidos con el mismo código: hay que pedir otro. */
  OTP_TOO_MANY_ATTEMPTS: { httpStatus: 429, userMessageKey: 'errors:otp_too_many_attempts' },
  /** Menos de 30 s desde el último código a ese número. */
  OTP_RESEND_TOO_SOON: { httpStatus: 429, userMessageKey: 'errors:otp_resend_too_soon' },
  /** Falta marcar 18+ o los términos. */
  TERMS_NOT_ACCEPTED: { httpStatus: 400, userMessageKey: 'errors:terms_not_accepted' },
  /** El país no está activo (decisión de Alan: «todavía no estamos en tu país»). */
  COUNTRY_NOT_AVAILABLE: { httpStatus: 403, userMessageKey: 'errors:country_not_available' },
  /** «Entrar» con un número sin cuenta. Solo se responde **después** de acertar el código. */
  NEEDS_SIGN_UP: { httpStatus: 404, userMessageKey: 'errors:needs_sign_up' },
  // Trabajos (Fase 3).
  /** «Quiero este trabajo» o «Avísame» en un trabajo que ya terminó. */
  CAMPAIGN_ENDED: { httpStatus: 409, userMessageKey: 'errors:campaign_ended' },
  /** «Quiero este trabajo» cuando ya no quedan lugares (S3·lleno). */
  CAMPAIGN_FULL: { httpStatus: 409, userMessageKey: 'errors:campaign_full' },
  /** «Avísame si se abren lugares» en un trabajo que todavía tiene lugares. */
  CAMPAIGN_NOT_FULL: { httpStatus: 409, userMessageKey: 'errors:campaign_not_full' },
  /** Trabajo privado sin acceso aprobado: primero hay que pedir acceso (S2b). */
  ACCESS_REQUIRED: { httpStatus: 403, userMessageKey: 'errors:access_required' },
  /** «Pedir acceso» en un trabajo público: no hace falta. */
  ACCESS_NOT_NEEDED: { httpStatus: 409, userMessageKey: 'errors:access_not_needed' },
  /** La marca ya dijo que no. Solo se puede volver a entrar con un código de invitación. */
  ACCESS_REJECTED: { httpStatus: 403, userMessageKey: 'errors:access_rejected' },
  /** Código de invitación que no existe, de otro trabajo, vencido, anulado o sin usos. */
  INVITE_CODE_INVALID: { httpStatus: 400, userMessageKey: 'errors:invite_code_invalid' },
  // Dinero y retiros (fases 6 y 7).
  /** La misma `Idempotency-Key` todavía se está procesando (la app reintentó muy rápido). */
  IDEMPOTENCY_KEY_IN_PROGRESS: {
    httpStatus: 409,
    userMessageKey: 'errors:idempotency_key_in_progress',
  },
  /** Retirar pide antes «Tus datos» (S5a) verificados. */
  KYC_REQUIRED: { httpStatus: 403, userMessageKey: 'errors:kyc_required' },
  /** El proveedor de verificación no aceptó los datos. */
  KYC_REJECTED: { httpStatus: 422, userMessageKey: 'errors:kyc_rejected' },
  /** El monto es menor que el mínimo del método en el país (`min_payout_cents`). */
  PAYOUT_BELOW_MINIMUM: { httpStatus: 422, userMessageKey: 'errors:payout_below_minimum' },
  /** El monto es mayor que «Tu dinero». */
  INSUFFICIENT_FUNDS: { httpStatus: 422, userMessageKey: 'errors:insufficient_funds' },
  /** Ese método de cobro no está activo en el país de la persona. */
  PAYOUT_METHOD_NOT_AVAILABLE: {
    httpStatus: 422,
    userMessageKey: 'errors:payout_method_not_available',
  },
  /** Cambiar o agregar una cuenta para cobrar pide un código por mensaje (CLAUDE.md §13). */
  VERIFICATION_CODE_REQUIRED: {
    httpStatus: 403,
    userMessageKey: 'errors:verification_code_required',
  },
  /** Webhook con firma inválida: no viene del proveedor. */
  WEBHOOK_SIGNATURE_INVALID: {
    httpStatus: 401,
    userMessageKey: 'errors:webhook_signature_invalid',
  },
  // Comunicación y perfil (fase 8 y 9).
  /** Responder en una conversación de «Escríbenos» que el equipo ya cerró: se escribe otra. */
  CONVERSATION_CLOSED: { httpStatus: 409, userMessageKey: 'errors:conversation_closed' },
  /** Borrar la cuenta (S6e) con un retiro todavía en camino: hay que esperar a que termine. */
  ACCOUNT_DELETION_BLOCKED: {
    httpStatus: 409,
    userMessageKey: 'errors:account_deletion_blocked',
  },
  /** El dinero cambió desde que la persona vio el aviso de S6e: se le vuelve a mostrar. */
  ACCOUNT_BALANCE_CHANGED: {
    httpStatus: 409,
    userMessageKey: 'errors:account_balance_changed',
  },
  // Publicar (fase 4).
  /**
   * Subir un video, ver «Mi trabajo» o escribirle al admin (S4g) sin haber tomado el trabajo
   * («Quiero este trabajo»).
   */
  CAMPAIGN_NOT_JOINED: { httpStatus: 403, userMessageKey: 'errors:campaign_not_joined' },
  /** S4a·!: lo pegado no es un link de un video de TikTok o de Instagram. */
  SUBMISSION_LINK_INVALID: { httpStatus: 400, userMessageKey: 'errors:submission_link_invalid' },
  /** S4a·!!: faltan reglas por confirmar (tienen que estar todas las del trabajo). */
  SUBMISSION_RULES_NOT_CONFIRMED: {
    httpStatus: 400,
    userMessageKey: 'errors:submission_rules_not_confirmed',
  },
  /** No tiene conectada (o venció) la red del link: primero S4b «Conecta tus redes». */
  SOCIAL_ACCOUNT_REQUIRED: { httpStatus: 403, userMessageKey: 'errors:social_account_required' },
  /** El video no está entre los videos de su cuenta conectada (CLAUDE.md §10.1). */
  SUBMISSION_VIDEO_NOT_FOUND: {
    httpStatus: 422,
    userMessageKey: 'errors:submission_video_not_found',
  },
  /** El video se publicó antes de tomar el trabajo (CLAUDE.md §10.1). */
  SUBMISSION_VIDEO_TOO_OLD: { httpStatus: 422, userMessageKey: 'errors:submission_video_too_old' },
  /** Ese video ya se envió (a este o a otro trabajo). */
  SUBMISSION_DUPLICATE: { httpStatus: 409, userMessageKey: 'errors:submission_duplicate' },
  /** «Pide otra revisión» en un video que no está «No se aceptó» o que ya se apeló (una vez). */
  APPEAL_NOT_ALLOWED: { httpStatus: 409, userMessageKey: 'errors:appeal_not_allowed' },
  /** La red no aceptó el inicio de sesión (código vencido o cancelado). */
  SOCIAL_AUTH_FAILED: { httpStatus: 400, userMessageKey: 'errors:social_auth_failed' },
  /** Esa cuenta de TikTok o Instagram ya está conectada a otra persona de Billete. */
  SOCIAL_ACCOUNT_IN_USE: { httpStatus: 409, userMessageKey: 'errors:social_account_in_use' },
  /** Ya tiene otra cuenta de esa red conectada: primero hay que desconectarla (S6c). */
  SOCIAL_ACCOUNT_ALREADY_CONNECTED: {
    httpStatus: 409,
    userMessageKey: 'errors:social_account_already_connected',
  },
  RATE_LIMITED: { httpStatus: 429, userMessageKey: 'errors:rate_limited' },
  INTERNAL_ERROR: { httpStatus: 500, userMessageKey: 'errors:internal_error' },
  /** Falta algo de lo que depende la API (la base de datos). `GET /health/ready` lo usa. */
  SERVICE_UNAVAILABLE: { httpStatus: 503, userMessageKey: 'errors:service_unavailable' },
} as const satisfies Record<string, { httpStatus: number; userMessageKey: `errors:${string}` }>;

export type ErrorCode = keyof typeof ERRORS;
export const ERROR_CODES = Object.keys(ERRORS) as ErrorCode[];

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERRORS, value);
}

/**
 * Error de negocio tipado. Lo lanza la API; el `errorHandler` lo convierte en
 * `{ error: { code, message } }` con su `httpStatus`.
 *
 * `message` es para quien programa (logs, depuración). **Nunca lleva datos personales.**
 * Lo que ve la persona sale de `userMessageKey`.
 */
export class AppError extends Error {
  override readonly name = 'AppError';
  readonly code: ErrorCode;
  readonly httpStatus: number;
  readonly userMessageKey: string;

  constructor(code: ErrorCode, message?: string, options?: { cause?: unknown }) {
    super(message ?? code, options);
    this.code = code;
    this.httpStatus = ERRORS[code].httpStatus;
    this.userMessageKey = ERRORS[code].userMessageKey;
  }

  toResponse(): ApiErrorResponse {
    return { error: { code: this.code, message: this.message } };
  }
}

/**
 * Forma de una respuesta de error. `code` es `string` y no el enum a propósito:
 * una versión vieja de la app debe poder leer códigos nuevos que agregue la API
 * (y mostrar el mensaje genérico con `isErrorCode`).
 */
export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
