export {
  AUTH_ALLOWED_ROUTES,
  AUTH_BASE_PATH,
  AUTH_INTENT_HEADER,
  AUTH_LIMITS,
  OTP_CHANNEL_HEADER,
  createAuth,
  type Auth,
  type CreateAuthOptions,
} from './create-auth';
export { toAppErrorBody } from './errors';
export { createConsoleOtpSender, maskPhone, type OtpSender } from './otp-sender';
