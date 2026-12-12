import {
  auditLog,
  campaignMembers,
  campaigns,
  devices,
  ledgerEntries,
  messages,
  notifications,
  outboxEvents,
  payoutAccounts,
  payouts,
  sessions,
  userKyc,
  users,
} from '@billete/db';
import { DEMO_PHONE } from '@billete/db/seeds';
import {
  CURRENT_TERMS_VERSION,
  accountDeletionCheckSchema,
  formatPhone,
  meSchema,
  termsStatusSchema,
} from '@billete/shared';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';
import * as ledger from '../ledger/service';

/** Perfil (S6, S6a, S6d, S6h, tema) y borrar la cuenta (S6e). */

let bed: MoneyTestbed;
let maria: string;

beforeAll(async () => {
  bed = await createMoneyTestbed();
  maria = await bed.sessionFor(bed.mariaId);
});

afterAll(async () => {
  await bed.close();
});

async function newPerson() {
  const id = await bed.createUser();
  return { id, token: await bed.sessionFor(id) };
}

async function me(token: string) {
  const res = await bed.call('GET', '/v1/me', { token });
  expect(res.status).toBe(200);
  return meSchema.parse(await res.json());
}

describe('GET /v1/me (S6, S6a)', () => {
  it('sin sesión: UNAUTHORIZED', async () => {
    const res = await bed.call('GET', '/v1/me');
    expect(await errorCode(res)).toBe('UNAUTHORIZED');
  });

  it('María: nombre, teléfono formateado, preferencias, términos y lo que ganó', async () => {
    expect(await me(maria)).toMatchObject({
      id: bed.mariaId,
      firstName: 'María',
      lastName: 'González',
      name: 'María González',
      // El formato de libphonenumber (el mismo helper que usa la app).
      phone: { e164: DEMO_PHONE, display: formatPhone(DEMO_PHONE) },
      countryCode: 'VE',
      photoUrl: null,
      themePref: 'system',
      fontScalePref: 'system',
      terms: { version: '2026-12-demo' },
      // 12.40 + 6.20 + 3.90 que ya pasaron a «Tu dinero» (S6: «Ganaste $X en Billete»).
      totalEarnedCents: 2250,
      currency: 'USD',
    });
  });

  it('una persona sin dinero ni términos', async () => {
    const person = await newPerson();
    expect(await me(person.token)).toMatchObject({ totalEarnedCents: 0, terms: null });
  });
});

describe('PATCH /v1/me', () => {
  it('cambia tema y tamaño de letra sin tocar lo demás', async () => {
    const person = await newPerson();
    const res = await bed.call('PATCH', '/v1/me', {
      token: person.token,
      body: { themePref: 'dark', fontScalePref: 'xlarge' },
    });
    expect(res.status).toBe(200);
    expect(meSchema.parse(await res.json())).toMatchObject({
      themePref: 'dark',
      fontScalePref: 'xlarge',
      name: expect.stringMatching(/^Prueba /) as string,
    });
  });

  it('nombre y apellido recomponen el nombre completo', async () => {
    const person = await newPerson();
    await bed.call('PATCH', '/v1/me', {
      token: person.token,
      body: { firstName: '  Ana ', lastName: 'Pérez' },
    });
    const first = await me(person.token);
    expect(first).toMatchObject({ firstName: 'Ana', lastName: 'Pérez', name: 'Ana Pérez' });
    await bed.call('PATCH', '/v1/me', { token: person.token, body: { lastName: 'Rojas' } });
    expect((await me(person.token)).name).toBe('Ana Rojas');
  });

  it('vacío, con valores que no existen o con campos que no se cambian aquí: VALIDATION_ERROR', async () => {
    for (const body of [
      {},
      { themePref: 'sepia' },
      { fontScalePref: 'huge' },
      { firstName: '' },
      { phoneE164: '+584125550000' },
      { countryCode: 'US' },
    ]) {
      const res = await bed.call('PATCH', '/v1/me', { token: maria, body });
      expect(await errorCode(res)).toBe('VALIDATION_ERROR');
    }
  });
});

describe('GET /v1/me/terms (S6d)', () => {
  it('María aceptó la versión del seed demo, que no es la vigente', async () => {
    const res = await bed.call('GET', '/v1/me/terms', { token: maria });
    const body = termsStatusSchema.parse(await res.json());
    expect(body.accepted).toMatchObject({
      version: '2026-12-demo',
      url: 'https://billete.app/terminos',
    });
    expect(body.current.version).toBe(CURRENT_TERMS_VERSION);
    expect(body.upToDate).toBe(false);
  });
});

describe('GET /v1/me/deletion (S6e)', () => {
  it('María tiene $22.50 y $10.20 en camino: puede borrar, pero se le avisa', async () => {
    const res = await bed.call('GET', '/v1/me/deletion', { token: maria });
    expect(accountDeletionCheckSchema.parse(await res.json())).toEqual({
      currency: 'USD',
      availableCents: 2250,
      pendingCents: 1020,
      hasMoney: true,
      blockedBy: null,
      canDelete: true,
    });
  });

  it('una persona sin dinero no tiene nada que avisar', async () => {
    const person = await newPerson();
    const res = await bed.call('GET', '/v1/me/deletion', { token: person.token });
    expect(accountDeletionCheckSchema.parse(await res.json())).toMatchObject({
      hasMoney: false,
      canDelete: true,
    });
  });
});

describe('DELETE /v1/me (S6e «Borrar mi cuenta»)', () => {
  const ack = (availableCents: number, pendingCents = 0) => ({
    acknowledgedAvailableCents: availableCents,
    acknowledgedPendingCents: pendingCents,
  });

  it('si el dinero cambió desde el aviso: ACCOUNT_BALANCE_CHANGED y no borra nada', async () => {
    const person = await newPerson();
    await bed.fund(person.id, 500);
    const res = await bed.call('DELETE', '/v1/me', { token: person.token, body: ack(0) });
    expect(await errorCode(res)).toBe('ACCOUNT_BALANCE_CHANGED');
    expect((await me(person.token)).name).toMatch(/^Prueba /);
    const missingBody = await bed.call('DELETE', '/v1/me', { token: person.token, body: {} });
    expect(await errorCode(missingBody)).toBe('VALIDATION_ERROR');
  });

  it('con un retiro en camino: ACCOUNT_DELETION_BLOCKED', async () => {
    const person = await newPerson();
    const [account] = await bed.db
      .insert(payoutAccounts)
      .values({
        userId: person.id,
        method: 'paypal',
        destinationEnc: 'cifrado-de-prueba',
        destinationMasked: 'p•••@gmail.com',
        isPrimary: true,
      })
      .returning({ id: payoutAccounts.id });
    await bed.db.insert(payouts).values({
      userId: person.id,
      payoutAccountId: account?.id ?? '',
      amountCents: 1000,
      provider: 'paypal',
      status: 'processing',
      idempotencyKey: `test:${newKey()}`,
    });
    const check = await bed.call('GET', '/v1/me/deletion', { token: person.token });
    expect(accountDeletionCheckSchema.parse(await check.json())).toMatchObject({
      blockedBy: 'payout_in_flight',
      canDelete: false,
    });
    const res = await bed.call('DELETE', '/v1/me', { token: person.token, body: ack(0) });
    expect(await errorCode(res)).toBe('ACCOUNT_DELETION_BLOCKED');
  });

  it('una cuenta del equipo no se borra desde la app', async () => {
    const [carlos] = await bed.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, 'carlos.demo@billete.app'));
    const token = await bed.sessionFor(carlos?.id ?? '');
    const res = await bed.call('DELETE', '/v1/me', { token, body: ack(0) });
    expect(await errorCode(res)).toBe('FORBIDDEN');
  });

  it('anonimiza, cierra las sesiones y deja el ledger intacto', async () => {
    const person = await newPerson();
    const [before] = await bed.db
      .select({ phone: users.phoneE164 })
      .from(users)
      .where(eq(users.id, person.id));
    await bed.fund(person.id, 700);
    const otherSession = await bed.sessionFor(person.id);
    const [warzone] = await bed.db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.title, 'Streamer de Warzone'));
    await bed.db
      .insert(campaignMembers)
      .values({ campaignId: warzone?.id ?? '', userId: person.id });
    await bed.call('PUT', '/v1/me/devices', {
      token: person.token,
      body: { expoPushToken: 'ExponentPushToken[eeeeeeeeeeeeeeeeeeeeee]', platform: 'ios' },
    });
    await bed.call('POST', '/v1/me/conversations', {
      token: person.token,
      idempotencyKey: newKey(),
      body: { topic: 'account', body: 'Mi cédula es V-12.345.678' },
    });
    await bed.db.insert(userKyc).values({
      userId: person.id,
      legalName: 'Persona de Prueba',
      documentType: 'national_id',
      documentNumberEnc: 'cifrado',
      city: 'Caracas',
      addressEnc: 'cifrado',
      countryCode: 'VE',
    });
    const entriesBefore = await bed.db.$count(ledgerEntries);

    const res = await bed.call('DELETE', '/v1/me', { token: person.token, body: ack(700) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: true });

    // Sin datos personales y sin sesiones.
    const [after] = await bed.db.select().from(users).where(eq(users.id, person.id));
    expect(after).toMatchObject({
      status: 'deleted',
      name: 'Cuenta borrada',
      firstName: null,
      lastName: null,
      phoneE164: null,
      email: null,
    });
    expect(await bed.db.$count(sessions, eq(sessions.userId, person.id))).toBe(0);
    for (const token of [person.token, otherSession]) {
      expect((await bed.call('GET', '/v1/me', { token })).status).toBe(401);
    }
    expect(await bed.db.$count(devices, eq(devices.userId, person.id))).toBe(0);
    expect(await bed.db.$count(userKyc, eq(userKyc.userId, person.id))).toBe(0);
    const [member] = await bed.db
      .select({ status: campaignMembers.status })
      .from(campaignMembers)
      .where(eq(campaignMembers.userId, person.id));
    expect(member?.status).toBe('left');
    const own = await bed.db
      .select({ body: messages.body })
      .from(messages)
      .where(eq(messages.senderId, person.id));
    expect(own.map((m) => m.body)).toEqual(['Mensaje borrado']);
    expect(await bed.db.$count(notifications, eq(notifications.userId, person.id))).toBe(0);

    // El ledger no se toca: el dinero sigue asentado a nombre de la cuenta anonimizada.
    expect(await bed.db.$count(ledgerEntries)).toBe(entriesBefore);
    expect(await ledger.userBalances(bed.db, person.id)).toEqual({
      availableCents: 700,
      pendingCents: 0,
    });

    // Queda auditado (sin datos personales) y el evento para borrar los archivos de Storage.
    const [audit] = await bed.db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.entityId, person.id), eq(auditLog.action, 'account.deleted')));
    expect(audit?.after).toEqual({ availableCents: 700, pendingCents: 0, kycKept: false });
    expect(JSON.stringify(audit)).not.toContain(before?.phone ?? 'x');
    const events = await bed.db
      .select({ payload: outboxEvents.payload })
      .from(outboxEvents)
      .where(eq(outboxEvents.type, 'account.deleted'));
    expect(events.map((event) => event.payload)).toContainEqual({ userId: person.id });

    // El número queda libre para una cuenta nueva.
    await bed.db.insert(users).values({ name: 'Nueva', phoneE164: before?.phone ?? null });
  });

  it('si ya cobró alguna vez, sus datos para cobrar se guardan (cifrados) por ahora', async () => {
    const person = await newPerson();
    await bed.db.insert(userKyc).values({
      userId: person.id,
      legalName: 'Persona de Prueba',
      documentType: 'national_id',
      documentNumberEnc: 'cifrado',
      city: 'Caracas',
      addressEnc: 'cifrado',
      countryCode: 'VE',
    });
    const [account] = await bed.db
      .insert(payoutAccounts)
      .values({
        userId: person.id,
        method: 'paypal',
        destinationEnc: 'cifrado-de-prueba',
        destinationMasked: 'p•••@gmail.com',
        isPrimary: true,
      })
      .returning({ id: payoutAccounts.id });
    await bed.db.insert(payouts).values({
      userId: person.id,
      payoutAccountId: account?.id ?? '',
      amountCents: 1000,
      provider: 'paypal',
      status: 'completed',
      idempotencyKey: `test:${newKey()}`,
    });
    const res = await bed.call('DELETE', '/v1/me', { token: person.token, body: ack(0) });
    expect(res.status).toBe(200);
    expect(await bed.db.$count(userKyc, eq(userKyc.userId, person.id))).toBe(1);
    const [archived] = await bed.db
      .select({ archivedAt: payoutAccounts.archivedAt, isPrimary: payoutAccounts.isPrimary })
      .from(payoutAccounts)
      .where(eq(payoutAccounts.userId, person.id));
    expect(archived?.isPrimary).toBe(false);
    expect(archived?.archivedAt).toBeInstanceOf(Date);
  });
});
