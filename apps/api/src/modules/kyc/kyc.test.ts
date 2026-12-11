import { userKyc } from '@billete/db';
import { kycSchema } from '@billete/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createFakeKycVerifier } from '../../providers/kyc';
import { createMoneyTestbed, errorCode, type MoneyTestbed } from '../../test-utils/money';

const DATA = {
  legal_name: 'María José González',
  document_number: 'V-27.418.553',
  city: 'Caracas',
  address: 'Av. Francisco de Miranda, Edif. Sol',
};

let bed: MoneyTestbed;

beforeAll(async () => {
  bed = await createMoneyTestbed();
});

afterAll(async () => {
  await bed.close();
});

describe('/v1/me/kyc', () => {
  it('pide sesión', async () => {
    expect((await bed.call('GET', '/v1/me/kyc')).status).toBe(401);
    expect((await bed.call('PUT', '/v1/me/kyc', { body: DATA })).status).toBe(401);
  });

  it('sin datos todavía: missing', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const res = await bed.call('GET', '/v1/me/kyc', { token });
    expect(kycSchema.parse(await res.json())).toEqual({ status: 'missing', kyc: null });
  });

  it('guarda cifrado, verifica con el proveedor falso y responde enmascarado', async () => {
    const userId = await bed.createUser('VE');
    const token = await bed.sessionFor(userId);
    const res = await bed.call('PUT', '/v1/me/kyc', { token, body: DATA });
    expect(res.status).toBe(200);
    const body = kycSchema.parse(await res.json());
    expect(body.status).toBe('verified');
    expect(body.kyc).toMatchObject({
      legal_name: 'María José González',
      document_type: 'cedula',
      document_number_masked: '•••••553',
      city: 'Caracas',
      country_code: 'VE',
    });
    // Ni el documento ni la dirección vuelven en claro.
    const raw = JSON.stringify(body);
    expect(raw).not.toContain('27.418');
    expect(raw).not.toContain('Miranda');

    // En la base, cifrados.
    const [row] = await bed.db.select().from(userKyc).where(eq(userKyc.userId, userId));
    expect(row?.documentNumberEnc).toMatch(/^v1\./);
    expect(row?.documentNumberEnc).not.toContain('27');
    expect(row?.addressEnc).not.toContain('Miranda');
    expect(bed.deps.cipher.decrypt(row?.addressEnc ?? '')).toBe(DATA.address);

    const again = kycSchema.parse(await (await bed.call('GET', '/v1/me/kyc', { token })).json());
    expect(again).toEqual(body);
  });

  it('corregir los datos los reemplaza (una sola fila por persona)', async () => {
    const userId = await bed.createUser('VE');
    const token = await bed.sessionFor(userId);
    await bed.call('PUT', '/v1/me/kyc', { token, body: DATA });
    const res = await bed.call('PUT', '/v1/me/kyc', {
      token,
      body: { ...DATA, city: 'Valencia', document_number: 'V-12.345.678' },
    });
    const body = kycSchema.parse(await res.json());
    expect(body.kyc).toMatchObject({ city: 'Valencia', document_number_masked: '•••••678' });
    const rows = await bed.db.select().from(userKyc).where(eq(userKyc.userId, userId));
    expect(rows).toHaveLength(1);
  });

  it('valida el formulario sin devolver lo que se mandó', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const res = await bed.call('PUT', '/v1/me/kyc', {
      token,
      body: { ...DATA, document_number: '<script>' },
    });
    expect(res.status).toBe(400);
    const body = JSON.stringify(await res.json());
    expect(body).toContain('VALIDATION_ERROR');
    expect(body).not.toContain('script');
  });

  it('si el proveedor rechaza los datos: KYC_REJECTED y no se guarda nada', async () => {
    const original = bed.deps.kycVerifier;
    bed.deps.kycVerifier = createFakeKycVerifier(() => 'rejected');
    try {
      const userId = await bed.createUser();
      const token = await bed.sessionFor(userId);
      const res = await bed.call('PUT', '/v1/me/kyc', { token, body: DATA });
      expect(res.status).toBe(422);
      expect(await errorCode(res)).toBe('KYC_REJECTED');
      expect(await bed.db.select().from(userKyc).where(eq(userKyc.userId, userId))).toEqual([]);
    } finally {
      bed.deps.kycVerifier = original;
    }
  });

  it('con verificación pendiente queda en pending (no puede retirar todavía)', async () => {
    const original = bed.deps.kycVerifier;
    bed.deps.kycVerifier = createFakeKycVerifier(() => 'pending');
    try {
      const token = await bed.sessionFor(await bed.createUser());
      const res = await bed.call('PUT', '/v1/me/kyc', { token, body: DATA });
      const body = kycSchema.parse(await res.json());
      expect(body.status).toBe('pending');
      expect(body.kyc?.verified_at).toBeNull();
    } finally {
      bed.deps.kycVerifier = original;
    }
  });
});
