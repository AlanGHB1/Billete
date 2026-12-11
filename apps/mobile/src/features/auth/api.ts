import { CURRENT_TERMS_VERSION, otpCodeSchema, type OtpChannel } from '@billete/shared';
import { ApiError, apiRequest } from '../../lib/api';
import { isDemoMode } from '../../lib/config';
import { resetDemo } from '../../lib/demo';
import { DEMO_TOKEN, useSession } from '../../lib/session';

/** Cabeceras del login (las mismas que lee `packages/auth`). */
const OTP_CHANNEL_HEADER = 'x-otp-channel';
const AUTH_INTENT_HEADER = 'x-auth-intent';

/** R2 y R2b: pide el código por WhatsApp o SMS. */
export async function sendOtp({ phoneE164, channel }: { phoneE164: string; channel: OtpChannel }) {
  await apiRequest('/api/auth/phone-number/send-otp', {
    method: 'POST',
    body: { phoneNumber: phoneE164 },
    headers: { [OTP_CHANNEL_HEADER]: channel },
    demo: () => ({ message: 'sent' }),
  });
}

export interface SignUpData {
  firstName: string;
  lastName: string;
  countryCode: string;
}

/**
 * Comprueba el código. Con `signUp` crea la cuenta (R2); sin él es «Entrar» (R2b) y, si el
 * número no tiene cuenta, la API responde `NEEDS_SIGN_UP` (solo después de acertar el código).
 * El token llega en la cabecera `set-auth-token` y se guarda cifrado.
 *
 * En modo demo vale cualquier código de 6 dígitos menos `111111`, que simula uno incorrecto.
 */
export async function verifyOtp({
  phoneE164,
  code,
  signUp,
}: {
  phoneE164: string;
  code: string;
  signUp?: SignUpData;
}) {
  const received: { token: string | null } = { token: null };
  const body = signUp
    ? {
        phoneNumber: phoneE164,
        code,
        ...signUp,
        isAdultConfirmed: true,
        termsVersionAccepted: CURRENT_TERMS_VERSION,
      }
    : { phoneNumber: phoneE164, code };

  await apiRequest('/api/auth/phone-number/verify', {
    method: 'POST',
    body,
    headers: signUp ? {} : { [AUTH_INTENT_HEADER]: 'login' },
    onResponse: (response) => {
      received.token = response.headers.get('set-auth-token');
    },
    demo: () => {
      if (!otpCodeSchema.safeParse(code).success || code === '111111') {
        throw new ApiError('OTP_INVALID', 400);
      }
      received.token = DEMO_TOKEN;
      return { status: true };
    },
  });

  if (!received.token) throw new ApiError('INTERNAL_ERROR', 500);
  await useSession.getState().setToken(received.token);
}

/** Cierra la sesión en el servidor (el token deja de valer) y la olvida en el teléfono. */
export async function signOut() {
  try {
    await apiRequest('/api/auth/sign-out', { method: 'POST', body: {}, demo: () => null });
  } catch {
    // Sin conexión o sesión ya caducada: igual se olvida aquí.
  }
  if (isDemoMode()) resetDemo();
  await useSession.getState().clear();
}
