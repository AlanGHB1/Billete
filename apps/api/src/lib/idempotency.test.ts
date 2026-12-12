import { idempotencyKeys } from '@billete/db';
import { AppError } from '@billete/shared';
import { createHash } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, type MoneyTestbed } from '../test-utils/money';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  hashRequest,
  readIdempotencyKey,
  releaseIdempotencyKey,
  runIdempotent,
} from './idempotency';

let bed: MoneyTestbed;

beforeAll(async () => {
  bed = await createMoneyTestbed();
});

afterAll(async () => {
  await bed.close();
});

const code = (promise: Promise<unknown>) =>
  promise.then(
    () => 'no falló',
    (error: unknown) => (error instanceof AppError ? error.code : String(error)),
  );

describe('readIdempotencyKey', () => {
  it('exige el header con un formato razonable', () => {
    expect(() => readIdempotencyKey(new Headers())).toThrow(AppError);
    expect(() => readIdempotencyKey(new Headers({ 'Idempotency-Key': 'corta' }))).toThrow();
    expect(readIdempotencyKey(new Headers({ 'Idempotency-Key': 'retiro-12345678' }))).toBe(
      'retiro-12345678',
    );
  });
});

describe('runIdempotent', () => {
  it('ejecuta una vez y repite la respuesta guardada', async () => {
    const userId = await bed.createUser();
    let runs = 0;
    const call = () =>
      runIdempotent(
        bed.db,
        { userId, scope: 'TEST', key: 'clave-uno-1234', request: { a: 1 } },
        () => {
          runs += 1;
          return Promise.resolve({ status: 201, body: { runs } });
        },
      );
    expect(await call()).toEqual({ status: 201, body: { runs: 1 }, replayed: false });
    expect(await call()).toEqual({ status: 201, body: { runs: 1 }, replayed: true });
    expect(runs).toBe(1);
  });

  it('si la operación falla no queda guardada y se puede reintentar', async () => {
    const userId = await bed.createUser();
    const input = { userId, scope: 'TEST', key: 'clave-dos-1234', request: {} };
    expect(
      await code(runIdempotent(bed.db, input, () => Promise.reject(new AppError('CONFLICT')))),
    ).toBe('CONFLICT');
    const ok = await runIdempotent(bed.db, input, () =>
      Promise.resolve({ status: 200, body: 'bien' }),
    );
    expect(ok.replayed).toBe(false);
  });

  it('una clave sin terminar responde IDEMPOTENCY_KEY_IN_PROGRESS; vencida, se reutiliza', async () => {
    const userId = await bed.createUser();
    const input = { userId, scope: 'TEST', key: 'clave-tres-123', request: {} };
    await bed.db.insert(idempotencyKeys).values({
      userId,
      scope: 'TEST',
      key: input.key,
      requestHash: createHash('sha256').update('{}').digest('hex'),
      expiresAt: new Date(Date.now() + 60_000),
    });
    expect(
      await code(runIdempotent(bed.db, input, () => Promise.resolve({ status: 200, body: 1 }))),
    ).toBe('IDEMPOTENCY_KEY_IN_PROGRESS');

    const expired = { ...input, key: 'clave-cuatro-1' };
    await bed.db.insert(idempotencyKeys).values({
      userId,
      scope: 'TEST',
      key: expired.key,
      requestHash: 'otro',
      responseStatus: 200,
      responseBody: 'viejo',
      completedAt: new Date(Date.now() - 2 * 86_400_000),
      expiresAt: new Date(Date.now() - 86_400_000),
    });
    const fresh = await runIdempotent(bed.db, expired, () =>
      Promise.resolve({ status: 200, body: 'nuevo' }),
    );
    expect(fresh).toEqual({ status: 200, body: 'nuevo', replayed: false });
  });
});

describe('claimIdempotencyKey (la base del middleware)', () => {
  it('reserva, repite lo guardado y, si se suelta, deja reintentar', async () => {
    const userId = await bed.createUser();
    const input = { userId, scope: 'TEST', key: 'clave-cinco-1', requestHash: hashRequest('{}') };
    const first = await claimIdempotencyKey(bed.db, input);
    expect(first.kind).toBe('claimed');
    expect(await code(claimIdempotencyKey(bed.db, input))).toBe('IDEMPOTENCY_KEY_IN_PROGRESS');
    expect(
      await code(claimIdempotencyKey(bed.db, { ...input, requestHash: hashRequest('{"a":1}') })),
    ).toBe('IDEMPOTENCY_KEY_MISMATCH');

    if (first.kind !== 'claimed') throw new Error('debía reservar');
    await releaseIdempotencyKey(bed.db, first.id);
    const again = await claimIdempotencyKey(bed.db, input);
    if (again.kind !== 'claimed') throw new Error('debía reservar otra vez');
    await completeIdempotencyKey(bed.db, again.id, { status: 201, body: { ok: true } });
    expect(await claimIdempotencyKey(bed.db, input)).toEqual({
      kind: 'replay',
      response: { status: 201, body: { ok: true }, replayed: true },
    });
  });
});
