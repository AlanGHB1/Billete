import { socialAccounts } from '@billete/db';
import { socialAccountListSchema, socialAccountSchema } from '@billete/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';

let bed: MoneyTestbed;
let maria: string;

beforeAll(async () => {
  bed = await createMoneyTestbed();
  maria = await bed.sessionFor(bed.mariaId);
});

afterAll(async () => {
  await bed.close();
});

const connect = (token: string, body: unknown, key: string | null = newKey()) =>
  bed.call('POST', '/v1/me/social-accounts', {
    token,
    body,
    ...(key ? { idempotencyKey: key } : {}),
  });

describe('GET /v1/me/social-accounts', () => {
  it('pide sesión', async () => {
    expect((await bed.call('GET', '/v1/me/social-accounts')).status).toBe(401);
  });

  it('María tiene su TikTok @maria.clips conectado, sin tokens en la respuesta', async () => {
    const res = await bed.call('GET', '/v1/me/social-accounts', { token: maria });
    expect(res.status).toBe(200);
    const raw: unknown = await res.json();
    expect(JSON.stringify(raw)).not.toMatch(/token/i);
    const body = socialAccountListSchema.parse(raw);
    expect(body.items).toEqual([
      expect.objectContaining({
        platform: 'tiktok',
        handle: '@maria.clips',
        status: 'active',
        followerCount: 1200,
      }),
    ]);
  });
});

describe('POST /v1/me/social-accounts (S4b «Conectar»)', () => {
  it('pide Idempotency-Key', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const res = await connect(token, { platform: 'tiktok', code: 'sin.clave' }, null);
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('conecta, guarda los tokens cifrados y volver a conectar la misma cuenta responde 200', async () => {
    const userId = await bed.createUser();
    const token = await bed.sessionFor(userId);
    const res = await connect(token, { platform: 'instagram', code: 'nueva.cuenta' });
    expect(res.status).toBe(201);
    const account = socialAccountSchema.parse(await res.json());
    expect(account).toMatchObject({ platform: 'instagram', handle: '@nueva.cuenta' });

    const [row] = await bed.db
      .select({ tokensEnc: socialAccounts.tokensEnc })
      .from(socialAccounts)
      .where(eq(socialAccounts.id, account.id));
    expect(row?.tokensEnc).toMatch(/^v1\./);
    expect(row?.tokensEnc).not.toContain('fake-access');

    const again = await connect(token, { platform: 'instagram', code: 'nueva.cuenta' });
    expect(again.status).toBe(200);
    expect(socialAccountSchema.parse(await again.json()).id).toBe(account.id);
  });

  it('otra cuenta de la misma red: primero hay que desconectar la que tiene', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    expect((await connect(token, { platform: 'tiktok', code: 'primera.cuenta' })).status).toBe(201);
    const res = await connect(token, { platform: 'tiktok', code: 'segunda.cuenta' });
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('SOCIAL_ACCOUNT_ALREADY_CONNECTED');
  });

  it('una cuenta de la red no puede estar en dos personas', async () => {
    const one = await bed.sessionFor(await bed.createUser());
    const two = await bed.sessionFor(await bed.createUser());
    expect((await connect(one, { platform: 'tiktok', code: 'cuenta.compartida' })).status).toBe(
      201,
    );
    const res = await connect(two, { platform: 'tiktok', code: 'cuenta.compartida' });
    expect(await errorCode(res)).toBe('SOCIAL_ACCOUNT_IN_USE');
  });

  it('si la red no acepta el código responde SOCIAL_AUTH_FAILED', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const res = await connect(token, { platform: 'tiktok', code: 'invalid' });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('SOCIAL_AUTH_FAILED');
  });
});

describe('DELETE /v1/me/social-accounts/:platform (S6c «Desconectar»)', () => {
  it('la desconecta, borra los tokens y ya no sale en la lista', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const created = socialAccountSchema.parse(
      await (await connect(token, { platform: 'tiktok', code: 'para.desconectar' })).json(),
    );
    const res = await bed.call('DELETE', '/v1/me/social-accounts/tiktok', { token });
    expect(res.status).toBe(204);

    const list = socialAccountListSchema.parse(
      await (await bed.call('GET', '/v1/me/social-accounts', { token })).json(),
    );
    expect(list.items).toEqual([]);
    const [row] = await bed.db
      .select({ status: socialAccounts.status, tokensEnc: socialAccounts.tokensEnc })
      .from(socialAccounts)
      .where(eq(socialAccounts.id, created.id));
    expect(row).toEqual({ status: 'revoked', tokensEnc: null });

    const again = await bed.call('DELETE', '/v1/me/social-accounts/tiktok', { token });
    expect(await errorCode(again)).toBe('NOT_FOUND');
  });

  it('reconectar la misma cuenta después de desconectarla la reactiva', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    await connect(token, { platform: 'instagram', code: 'vuelve.luego' });
    await bed.call('DELETE', '/v1/me/social-accounts/instagram', { token });
    const res = await connect(token, { platform: 'instagram', code: 'vuelve.luego' });
    expect(res.status).toBe(200);
    expect(socialAccountSchema.parse(await res.json()).status).toBe('active');
  });
});
