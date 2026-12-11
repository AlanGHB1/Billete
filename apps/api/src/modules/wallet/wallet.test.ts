import { balanceSchema, movementsPageSchema, pendingEarningsSchema } from '@billete/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, errorCode, type MoneyTestbed } from '../../test-utils/money';

let bed: MoneyTestbed;
let maria: string;

beforeAll(async () => {
  bed = await createMoneyTestbed();
  maria = await bed.sessionFor(bed.mariaId);
});

afterAll(async () => {
  await bed.close();
});

describe('GET /v1/me/balance', () => {
  it('pide sesión', async () => {
    const res = await bed.call('GET', '/v1/me/balance');
    expect(res.status).toBe(401);
    expect(await errorCode(res)).toBe('UNAUTHORIZED');
  });

  it('María: $22.50 disponibles y $10.20 en camino, calculados desde el ledger', async () => {
    const res = await bed.call('GET', '/v1/me/balance', { token: maria });
    expect(res.status).toBe(200);
    const body = balanceSchema.parse(await res.json());
    expect(body).toEqual({
      currency: 'USD',
      availableCents: 2250,
      pendingCents: 1020,
      // Pasaron a «Tu dinero» en los últimos 7 días: $12.40 (hace 30 min) + $6.20 (ayer).
      thisWeekCents: 1860,
      minPayoutCents: 1000,
      missingCents: 0,
      pendingCoversMissing: false,
      canWithdraw: true,
      notice: null,
      latestPayoutId: null,
    });
  });

  it('una persona nueva ve todo en 0 y cuánto le falta para el mínimo', async () => {
    const token = await bed.sessionFor(await bed.createUser('VE'));
    const body = balanceSchema.parse(
      await (await bed.call('GET', '/v1/me/balance', { token })).json(),
    );
    expect(body).toMatchObject({
      availableCents: 0,
      pendingCents: 0,
      thisWeekCents: 0,
      minPayoutCents: 1000,
      missingCents: 1000,
      canWithdraw: false,
    });
  });

  it('«Te faltan $X»: con $3.70 faltan $6.30, y lo en camino alcanza si es suficiente', async () => {
    const userId = await bed.createUser('VE');
    await bed.fund(userId, 370);
    const token = await bed.sessionFor(userId);
    const body = balanceSchema.parse(
      await (await bed.call('GET', '/v1/me/balance', { token })).json(),
    );
    expect(body).toMatchObject({
      availableCents: 370,
      missingCents: 630,
      pendingCoversMissing: false,
      canWithdraw: false,
    });
  });
});

describe('GET /v1/me/movements', () => {
  it('lista lo que entró a «Tu dinero», del más nuevo al más viejo, con el trabajo', async () => {
    const res = await bed.call('GET', '/v1/me/movements', { token: maria });
    expect(res.status).toBe(200);
    const page = movementsPageSchema.parse(await res.json());
    expect(
      page.items.map((item) => [item.kind, item.amountCents, item.campaignTitle, item.videoTitle]),
    ).toEqual([
      ['earning', 1240, 'Streamer de Warzone', 'Jugada del minuto 42'],
      ['earning', 620, 'Streamer de Warzone', 'Reacción al final'],
      ['earning', 390, 'Podcast Negocios Locales', 'La idea del minuto 8'],
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it('pagina por cursor sin repetir ni saltar movimientos', async () => {
    const first = movementsPageSchema.parse(
      await (await bed.call('GET', '/v1/me/movements?limit=2', { token: maria })).json(),
    );
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).not.toBeNull();
    const second = movementsPageSchema.parse(
      await (
        await bed.call(
          'GET',
          `/v1/me/movements?limit=2&cursor=${encodeURIComponent(first.nextCursor ?? '')}`,
          { token: maria },
        )
      ).json(),
    );
    expect(second.items.map((item) => item.amountCents)).toEqual([390]);
    expect(second.nextCursor).toBeNull();
  });

  it('un cursor inventado responde VALIDATION_ERROR', async () => {
    const res = await bed.call('GET', '/v1/me/movements?cursor=no-es-un-cursor', { token: maria });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('VALIDATION_ERROR');
  });
});

describe('GET /v1/me/pending-earnings', () => {
  it('explica los $10.20 en camino: cada video que cuenta vistas y cuándo termina', async () => {
    const res = await bed.call('GET', '/v1/me/pending-earnings', { token: maria });
    expect(res.status).toBe(200);
    const body = pendingEarningsSchema.parse(await res.json());
    expect(body.totalCents).toBe(1020);
    expect(
      body.items.map((item) => [item.campaignTitle, item.videoTitle, item.amountCents]),
    ).toEqual([
      // Primero el que termina antes (subido hace 2 días).
      ['Podcast Negocios Locales', 'Consejo para vender más', 340],
      ['Streamer de Warzone', 'Clip de hoy', 680],
    ]);
    for (const item of body.items) {
      expect(item.status).toBe('counting');
      expect(item.countingEndsAt).not.toBeNull();
    }
  });
});
