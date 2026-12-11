import { payoutAccounts } from '@billete/db';
import {
  payoutAccountListSchema,
  payoutAccountSchema,
  payoutMethodListSchema,
} from '@billete/shared';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';

let bed: MoneyTestbed;

beforeAll(async () => {
  bed = await createMoneyTestbed();
});

afterAll(async () => {
  await bed.close();
});

describe('GET /v1/me/payout-methods', () => {
  it('Venezuela: PayPal sin costo y Binance $0.50, con el mínimo y el tiempo de llegada', async () => {
    const token = await bed.sessionFor(await bed.createUser('VE'));
    const res = await bed.call('GET', '/v1/me/payout-methods', { token });
    expect(payoutMethodListSchema.parse(await res.json())).toEqual({
      country_code: 'VE',
      items: [
        {
          method: 'paypal',
          fee_cents: 0,
          min_payout_cents: 1000,
          eta_text_key: 'payouts:eta_one_to_two_days',
        },
        {
          method: 'binance',
          fee_cents: 50,
          min_payout_cents: 1000,
          eta_text_key: 'payouts:eta_minutes',
        },
      ],
    });
  });

  it('EE. UU.: solo PayPal (decisión del 2026-12-07)', async () => {
    const token = await bed.sessionFor(await bed.createUser('US'));
    const body = payoutMethodListSchema.parse(
      await (await bed.call('GET', '/v1/me/payout-methods', { token })).json(),
    );
    expect(body.items.map((item) => item.method)).toEqual(['paypal']);
  });
});

describe('/v1/me/payout-accounts', () => {
  it('pide sesión', async () => {
    expect((await bed.call('GET', '/v1/me/payout-accounts')).status).toBe(401);
  });

  it('crear pide Idempotency-Key', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const res = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'paypal', destination: 'maria.gonzalez@gmail.com' },
    });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('guarda la primera cuenta cifrada y la muestra enmascarada', async () => {
    const userId = await bed.createUser();
    const token = await bed.sessionFor(userId);
    const key = newKey();
    const body = { method: 'paypal', destination: ' Maria.Gonzalez@Gmail.com ' };
    const res = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body,
      idempotencyKey: key,
    });
    expect(res.status).toBe(201);
    const account = payoutAccountSchema.parse(await res.json());
    expect(account).toMatchObject({
      method: 'paypal',
      destination_masked: 'm•••@gmail.com',
      is_primary: true,
      verified_at: null,
    });

    const [row] = await bed.db
      .select()
      .from(payoutAccounts)
      .where(eq(payoutAccounts.userId, userId));
    expect(row?.destinationEnc).not.toContain('gonzalez');
    expect(bed.deps.cipher.decrypt(row?.destinationEnc ?? '')).toBe('maria.gonzalez@gmail.com');

    // Reintento con la misma clave: la misma respuesta, sin crear otra cuenta.
    const replay = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body,
      idempotencyKey: key,
    });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('idempotent-replayed')).toBe('true');
    expect(await replay.json()).toEqual(account);
    expect(
      await bed.db.select().from(payoutAccounts).where(eq(payoutAccounts.userId, userId)),
    ).toHaveLength(1);

    // La misma clave con otro cuerpo no se acepta.
    const mismatch = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'binance', destination: '382914557' },
      idempotencyKey: key,
    });
    expect(mismatch.status).toBe(422);
    expect(await errorCode(mismatch)).toBe('IDEMPOTENCY_KEY_MISMATCH');

    const list = payoutAccountListSchema.parse(
      await (await bed.call('GET', '/v1/me/payout-accounts', { token })).json(),
    );
    expect(list.items).toEqual([account]);
  });

  it('Binance guarda el Pay ID sin espacios y enmascara los últimos 4', async () => {
    const token = await bed.sessionFor(await bed.createUser('VE'));
    const res = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'binance', destination: '382 914 557' },
      idempotencyKey: newKey(),
    });
    expect(res.status).toBe(201);
    expect(payoutAccountSchema.parse(await res.json()).destination_masked).toBe('•••••4557');
  });

  it('valida el destino según el método', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    for (const body of [
      { method: 'paypal', destination: 'no-es-un-correo' },
      { method: 'binance', destination: 'abc' },
      { method: 'zelle', destination: 'x' },
    ]) {
      const res = await bed.call('POST', '/v1/me/payout-accounts', {
        token,
        body,
        idempotencyKey: newKey(),
      });
      expect(res.status).toBe(400);
    }
  });

  it('un método apagado en el país no se puede guardar', async () => {
    const token = await bed.sessionFor(await bed.createUser('US'));
    const res = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'binance', destination: '382914557' },
      idempotencyKey: newKey(),
    });
    expect(res.status).toBe(422);
    expect(await errorCode(res)).toBe('PAYOUT_METHOD_NOT_AVAILABLE');
  });

  it('agregar o cambiar después de la primera pide código, también tras borrarla', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const first = payoutAccountSchema.parse(
      await (
        await bed.call('POST', '/v1/me/payout-accounts', {
          token,
          body: { method: 'paypal', destination: 'uno@example.com' },
          idempotencyKey: newKey(),
        })
      ).json(),
    );

    const second = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'binance', destination: '382914557' },
      idempotencyKey: newKey(),
    });
    expect(second.status).toBe(403);
    expect(await errorCode(second)).toBe('VERIFICATION_CODE_REQUIRED');

    const removed = await bed.call('DELETE', `/v1/me/payout-accounts/${first.id}`, { token });
    expect(removed.status).toBe(204);
    const list = payoutAccountListSchema.parse(
      await (await bed.call('GET', '/v1/me/payout-accounts', { token })).json(),
    );
    expect(list.items).toEqual([]);

    const afterDelete = await bed.call('POST', '/v1/me/payout-accounts', {
      token,
      body: { method: 'paypal', destination: 'otro@example.com' },
      idempotencyKey: newKey(),
    });
    expect(await errorCode(afterDelete)).toBe('VERIFICATION_CODE_REQUIRED');
  });

  it('no se puede borrar la cuenta de otra persona', async () => {
    const ownerToken = await bed.sessionFor(await bed.createUser());
    const account = payoutAccountSchema.parse(
      await (
        await bed.call('POST', '/v1/me/payout-accounts', {
          token: ownerToken,
          body: { method: 'paypal', destination: 'duena@example.com' },
          idempotencyKey: newKey(),
        })
      ).json(),
    );
    const otherToken = await bed.sessionFor(await bed.createUser());
    const res = await bed.call('DELETE', `/v1/me/payout-accounts/${account.id}`, {
      token: otherToken,
    });
    expect(res.status).toBe(404);
  });
});
