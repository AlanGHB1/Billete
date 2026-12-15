import { describe, expect, it } from 'vitest';
import { createConsoleOtpSender, maskPhone } from './otp-sender';
import { toAppErrorBody } from './errors';

describe('maskPhone', () => {
  it('deja ver solo el prefijo y los dos últimos dígitos', () => {
    expect(maskPhone('+584125550134')).toBe('+58••••••••34');
    expect(maskPhone('+1234')).toBe('•••••');
  });
});

describe('createConsoleOtpSender', () => {
  it('escribe el código con el número enmascarado', async () => {
    const lines: string[] = [];
    await createConsoleOtpSender((line) => lines.push(line)).send({
      phoneE164: '+584125550134',
      code: '123456',
      channel: 'whatsapp',
    });
    expect(lines).toEqual(['[desarrollo] Código por whatsapp para +58••••••••34: 123456']);
    expect(lines[0]).not.toContain('5550134');
  });
});

describe('toAppErrorBody', () => {
  it.each([
    [400, { code: 'INVALID_OTP', message: 'Invalid OTP' }, 'OTP_INVALID', 400],
    [400, { code: 'OTP_NOT_FOUND' }, 'OTP_EXPIRED', 400],
    [403, { code: 'TOO_MANY_ATTEMPTS' }, 'OTP_TOO_MANY_ATTEMPTS', 429],
    [404, { code: 'NEEDS_SIGN_UP' }, 'NEEDS_SIGN_UP', 404],
    [429, { message: 'Too many requests' }, 'RATE_LIMITED', 429],
    [401, null, 'UNAUTHORIZED', 401],
    [500, { code: 'ALGO_RARO' }, 'INTERNAL_ERROR', 500],
  ])('%i %j → %s', (status, body, code, httpStatus) => {
    expect(toAppErrorBody(status, body)).toEqual({
      status: httpStatus,
      body: { error: { code, message: code } },
    });
  });
});
