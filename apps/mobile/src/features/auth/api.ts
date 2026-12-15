import {
  AUTH_BASE_PATH,
  AUTH_INTENT_HEADER,
  CURRENT_TERMS_VERSION,
  OTP_CHANNEL_HEADER,
  authSessionSchema,
  type AuthSession,
  type OtpChannel,
} from '@billete/shared';
import { ApiError, apiFetch, apiUrl } from '../../lib/apiClient';

/** Rutas del login (Better Auth en la API, CLAUDE.md §7). */
const authUrl = (path: string) => apiUrl(`${AUTH_BASE_PATH}${path}`);

/** Pide el código de 6 dígitos por WhatsApp o SMS. */
export async function requestCode(phoneE164: string, channel: OtpChannel): Promise<void> {
  await apiFetch(authUrl('/phone-number/send-otp'), {
    method: 'POST',
    headers: { [OTP_CHANNEL_HEADER]: channel },
    body: JSON.stringify({ phoneNumber: phoneE164 }),
  });
}

/** Lo que pide Crear cuenta (R2) además del teléfono y el código. */
export interface SignUpProfile {
  firstName: string;
  lastName: string;
  countryCode: string;
}

export type VerifyCodeInput = { phoneE164: string; code: string } & (
  { intent: 'login' } | { intent: 'signUp'; profile: SignUpProfile }
);

/**
 * Verifica el código y abre la sesión. Con `signUp` crea la cuenta; la pantalla solo lo llama
 * con las dos casillas marcadas (18+ y términos), y la API lo vuelve a comprobar.
 * Con `login`, si el número no tiene cuenta, la API responde NEEDS_SIGN_UP.
 * Devuelve el token de la sesión nueva.
 */
export async function verifyCode(input: VerifyCodeInput): Promise<string> {
  const body =
    input.intent === 'signUp'
      ? {
          phoneNumber: input.phoneE164,
          code: input.code,
          ...input.profile,
          isAdultConfirmed: true,
          termsVersionAccepted: CURRENT_TERMS_VERSION,
        }
      : { phoneNumber: input.phoneE164, code: input.code };
  const response = await apiFetch(authUrl('/phone-number/verify'), {
    method: 'POST',
    headers: input.intent === 'login' ? { [AUTH_INTENT_HEADER]: 'login' } : {},
    body: JSON.stringify(body),
  });
  const token = response.headers.get('set-auth-token');
  if (!token) throw new ApiError('unknown', response.status);
  return token;
}

/** La sesión de este token, o `null` si ya no vale. */
export async function fetchSession(): Promise<AuthSession> {
  const response = await apiFetch(authUrl('/get-session'));
  return authSessionSchema.parse(await response.json());
}

/** Anula el token en el servidor (CLAUDE.md §7: cerrar sesión revoca en el servidor). */
export async function revokeSession(): Promise<void> {
  await apiFetch(authUrl('/sign-out'), { method: 'POST', body: '{}' });
}
