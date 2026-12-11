import { describe, expect, it } from 'vitest';
import {
  detectCountry,
  formatPhone,
  listDialCodes,
  normalizePhone,
  otpChannelSchema,
  otpCodeSchema,
  personNameSchema,
  phoneE164Schema,
  signUpSchema,
} from './auth';

// Números de ejemplo con el bloque 555 de prueba: nunca números reales.
const VE = '+584125550134';
const US = '+12125550134';

describe('normalizePhone', () => {
  it('acepta el número con prefijo, con espacios o guiones', () => {
    expect(normalizePhone('+58 412 555 0134')).toBe(VE);
    expect(normalizePhone('+1 (212) 555-0134')).toBe(US);
  });

  it('usa el país por defecto si se escribe sin prefijo', () => {
    expect(normalizePhone('0412 555 0134', 'VE')).toBe(VE);
    expect(normalizePhone('412 555 0134', 'VE')).toBe(VE);
  });

  it('devuelve null si el número no es válido', () => {
    expect(normalizePhone('123')).toBeNull();
    expect(normalizePhone('+58 999')).toBeNull();
    expect(normalizePhone('hola')).toBeNull();
  });
});

describe('formatPhone', () => {
  it('separa el prefijo y los grupos de números', () => {
    expect(formatPhone('+584145550134')).toBe('+58 414 5550134');
    expect(formatPhone('+12025550134')).toBe('+1 202 555 0134');
  });

  it('si no lo entiende, lo deja igual', () => {
    expect(formatPhone('hola')).toBe('hola');
  });
});

describe('listDialCodes', () => {
  it('da todos los países con su prefijo', () => {
    const list = listDialCodes();
    expect(list.length).toBeGreaterThan(200);
    const byCode = Object.fromEntries(list.map((c) => [c.code, c.dialCode]));
    expect(byCode).toMatchObject({ VE: '+58', US: '+1', ES: '+34', CO: '+57', MX: '+52' });
    expect(
      list.every((c) => /^[A-Z]{2}$/.test(c.code) && /^\+[1-9][0-9]{0,3}$/.test(c.dialCode)),
    ).toBe(true);
  });
});

describe('detectCountry', () => {
  it('propone el país del número', () => {
    expect(detectCountry(VE)).toBe('VE');
    expect(detectCountry(US)).toBe('US');
    expect(detectCountry('+573015550134')).toBe('CO');
  });
});

describe('phoneE164Schema', () => {
  it('pide el formato E.164 ya normalizado', () => {
    expect(phoneE164Schema.safeParse(VE).success).toBe(true);
    expect(phoneE164Schema.safeParse('+58 412 555 0134').success).toBe(false);
    expect(phoneE164Schema.safeParse('04125550134').success).toBe(false);
    expect(phoneE164Schema.safeParse('+58412').success).toBe(false);
  });
});

describe('otpCodeSchema y otpChannelSchema', () => {
  it('el código tiene exactamente 6 dígitos', () => {
    expect(otpCodeSchema.safeParse('482917').success).toBe(true);
    expect(otpCodeSchema.safeParse('4829').success).toBe(false);
    expect(otpCodeSchema.safeParse('48291a').success).toBe(false);
    expect(otpCodeSchema.safeParse('4829170').success).toBe(false);
  });

  it('el canal es WhatsApp o SMS', () => {
    expect(otpChannelSchema.safeParse('whatsapp').success).toBe(true);
    expect(otpChannelSchema.safeParse('sms').success).toBe(true);
    expect(otpChannelSchema.safeParse('email').success).toBe(false);
  });
});

describe('personNameSchema', () => {
  it('quita espacios a los lados y no acepta vacío', () => {
    expect(personNameSchema.parse('  María ')).toBe('María');
    expect(personNameSchema.safeParse('   ').success).toBe(false);
    expect(personNameSchema.safeParse('a'.repeat(61)).success).toBe(false);
  });
});

describe('signUpSchema', () => {
  const valid = {
    firstName: 'María',
    lastName: 'Pérez',
    phoneNumber: VE,
    countryCode: 'VE',
    channel: 'whatsapp',
    isAdultConfirmed: true,
    termsVersionAccepted: '2026-12-v1',
  };

  it('acepta un alta completa', () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it('no acepta sin la casilla de 18+', () => {
    expect(signUpSchema.safeParse({ ...valid, isAdultConfirmed: false }).success).toBe(false);
  });

  it('no acepta sin apellido ni con un país mal escrito', () => {
    expect(signUpSchema.safeParse({ ...valid, lastName: '' }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, countryCode: 've' }).success).toBe(false);
  });
});
