import { randomUUID } from 'node:crypto';
import {
  campaignAccessRequests,
  campaignInviteCodes,
  campaigns,
  campaignSlotAlerts,
  idempotencyKeys,
} from '@billete/db';
import { DEMO_INVITE_CODE, DEMO_PHONE } from '@billete/db/seeds';
import {
  accessRequestResponseSchema,
  jobDetailSchema,
  jobJoinResponseSchema,
  myJobListResponseSchema,
  nextStepResponseSchema,
  slotAlertResponseSchema,
} from '@billete/shared';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, errorCode } from '../../testing/test-app';
import { INVITE_CODE_FAILURES } from './service';

/** Acciones de trabajos: tomar uno, pedir acceso a una privada y «Avísame si se abren lugares». */

let t: Awaited<ReturnType<typeof createTestApp>>;
let maria: string;
let pedro: string;
let pedroId: string;
const ids = { warzone: '', noches: '', moda: '', artista: '' };

beforeAll(async () => {
  t = await createTestApp({ demo: true });
  const rows = await t.db.select({ id: campaigns.id, title: campaigns.title }).from(campaigns);
  const idOf = (title: string) => rows.find((row) => row.title === title)?.id ?? '';
  ids.warzone = idOf('Streamer de Warzone');
  ids.noches = idOf('Noches de Caracas');
  ids.moda = idOf('[Marca de moda]');
  ids.artista = idOf('[Artista urbano]');
  maria = await t.login(DEMO_PHONE);
  // Número de ejemplo con 555: nunca real.
  pedro = await t.login('+584125550199', { firstName: 'Pedro', lastName: 'Pérez' });
  const session = await t.app.request('/api/auth/get-session', {
    headers: { authorization: `Bearer ${pedro}` },
  });
  pedroId = ((await session.json()) as { user: { id: string } }).user.id;
});

afterAll(async () => {
  await t.close();
});

function call(
  method: 'POST' | 'PUT' | 'DELETE' | 'GET',
  path: string,
  options: { token?: string; body?: unknown; key?: string | null } = {},
) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  // Por defecto, una clave nueva en cada llamada (como hace la app en cada toque).
  if (options.key !== null && method === 'POST')
    headers['idempotency-key'] = options.key ?? randomUUID();
  return Promise.resolve(
    t.app.request(path, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    }),
  );
}

const requestAccess = (token: string, campaignId: string, body: unknown = {}, key?: string) =>
  call('POST', `/v1/campaigns/${campaignId}/access-requests`, { token, body, key });

const join = (token: string, campaignId: string) =>
  call('POST', `/v1/campaigns/${campaignId}/join`, { token });

async function slotsTaken(campaignId: string) {
  const [row] = await t.db
    .select({ slotsTaken: campaigns.slotsTaken, status: campaigns.status })
    .from(campaigns)
    .where(eq(campaigns.id, campaignId));
  return row;
}

describe('sin sesión', () => {
  it('las acciones responden UNAUTHORIZED', async () => {
    const calls = [
      call('POST', `/v1/campaigns/${ids.warzone}/join`),
      call('POST', `/v1/campaigns/${ids.moda}/access-requests`, { body: {} }),
      call('PUT', `/v1/campaigns/${ids.noches}/slot-alert`),
      call('DELETE', `/v1/campaigns/${ids.noches}/slot-alert`),
    ];
    for (const res of await Promise.all(calls)) {
      expect(res.status).toBe(401);
      expect(await errorCode(res)).toBe('UNAUTHORIZED');
    }
  });
});

describe('POST /v1/campaigns/:id/access-requests (S2b)', () => {
  it('pide la clave Idempotency-Key', async () => {
    const res = await call('POST', `/v1/campaigns/${ids.artista}/access-requests`, {
      token: maria,
      body: {},
      key: null,
    });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('en un trabajo público no hace falta: ACCESS_NOT_NEEDED', async () => {
    const res = await requestAccess(maria, ids.warzone);
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('ACCESS_NOT_NEEDED');
  });

  it('sin código queda pendiente (S2c) y pedirlo otra vez devuelve el mismo pedido', async () => {
    const first = await requestAccess(maria, ids.artista);
    expect(first.status).toBe(200);
    const body = accessRequestResponseSchema.parse(await first.json());
    expect(body).toMatchObject({
      campaignId: ids.artista,
      status: 'pending',
      viaInviteCode: false,
      decidedAt: null,
    });

    const again = accessRequestResponseSchema.parse(
      await (await requestAccess(maria, ids.artista)).json(),
    );
    expect(again).toEqual(body);
    expect(
      await t.db.$count(campaignAccessRequests, eq(campaignAccessRequests.campaignId, ids.artista)),
    ).toBe(1);

    const detail = jobDetailSchema.parse(
      await (
        await t.app.request(`/v1/campaigns/${ids.artista}`, {
          headers: { authorization: `Bearer ${maria}` },
        })
      ).json(),
    );
    expect(detail.viewer?.access).toBe('pending');
    expect(detail.content).toBeNull();
  });

  it('la misma clave repite la respuesta; con otro cuerpo, IDEMPOTENCY_KEY_MISMATCH', async () => {
    const key = randomUUID();
    const first = await requestAccess(pedro, ids.artista, {}, key);
    expect(first.status).toBe(200);
    const replay = await requestAccess(pedro, ids.artista, {}, key);
    expect(replay.status).toBe(200);
    expect(replay.headers.get('idempotent-replayed')).toBe('true');
    expect(await replay.json()).toEqual(await first.json());

    const mismatch = await requestAccess(pedro, ids.artista, { inviteCode: 'OTRO-CODIGO' }, key);
    expect(mismatch.status).toBe(422);
    expect(await errorCode(mismatch)).toBe('IDEMPOTENCY_KEY_MISMATCH');
  });

  it('un código que no sirve responde INVITE_CODE_INVALID (también el de otro trabajo)', async () => {
    const wrong = await requestAccess(maria, ids.moda, { inviteCode: 'NO-EXISTE' });
    expect(wrong.status).toBe(400);
    expect(await errorCode(wrong)).toBe('INVITE_CODE_INVALID');

    const otherJob = await requestAccess(maria, ids.artista, { inviteCode: DEMO_INVITE_CODE });
    expect(await errorCode(otherJob)).toBe('INVITE_CODE_INVALID');

    const format = await requestAccess(maria, ids.moda, { inviteCode: '¡hola!' });
    expect(format.status).toBe(400);
    expect(await errorCode(format)).toBe('VALIDATION_ERROR');
  });

  it('con el código entra al momento, aunque lo escriba en minúsculas y con espacios', async () => {
    const res = await requestAccess(maria, ids.moda, { inviteCode: ' moda-demo ' });
    expect(res.status).toBe(200);
    expect(accessRequestResponseSchema.parse(await res.json())).toMatchObject({
      status: 'approved',
      viaInviteCode: true,
    });
    const [code] = await t.db
      .select({ usesCount: campaignInviteCodes.usesCount })
      .from(campaignInviteCodes)
      .where(eq(campaignInviteCodes.code, DEMO_INVITE_CODE));
    expect(code?.usesCount).toBe(1);

    // Repetirlo no gasta otro uso del código.
    await requestAccess(maria, ids.moda, { inviteCode: DEMO_INVITE_CODE });
    const [after] = await t.db
      .select({ usesCount: campaignInviteCodes.usesCount })
      .from(campaignInviteCodes)
      .where(eq(campaignInviteCodes.code, DEMO_INVITE_CODE));
    expect(after?.usesCount).toBe(1);

    // Ahora ve el trabajo entero.
    const detail = jobDetailSchema.parse(
      await (
        await t.app.request(`/v1/campaigns/${ids.moda}`, {
          headers: { authorization: `Bearer ${maria}` },
        })
      ).json(),
    );
    expect(detail.viewer?.access).toBe('approved');
    expect(detail.content?.requiredHashtag).toBe('#MarcaDeModa');
  });

  it('un código vencido o sin usos tampoco sirve', async () => {
    await t.db.insert(campaignInviteCodes).values([
      { campaignId: ids.artista, code: 'VENCIDO', expiresAt: new Date(Date.now() - 1000) },
      { campaignId: ids.artista, code: 'SIN-USOS', maxUses: 1, usesCount: 1 },
    ]);
    for (const inviteCode of ['VENCIDO', 'SIN-USOS']) {
      expect(await errorCode(await requestAccess(pedro, ids.artista, { inviteCode }))).toBe(
        'INVITE_CODE_INVALID',
      );
    }
  });

  it('tras un «no» de la marca, solo se vuelve a entrar con código', async () => {
    await t.db
      .update(campaignAccessRequests)
      .set({ status: 'rejected', decidedAt: new Date() })
      .where(
        and(
          eq(campaignAccessRequests.campaignId, ids.artista),
          eq(campaignAccessRequests.userId, pedroId),
        ),
      );
    const res = await requestAccess(pedro, ids.artista);
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('ACCESS_REJECTED');

    await t.db.insert(campaignInviteCodes).values({ campaignId: ids.artista, code: 'FANS-2026' });
    const withCode = await requestAccess(pedro, ids.artista, { inviteCode: 'FANS-2026' });
    expect(accessRequestResponseSchema.parse(await withCode.json()).status).toBe('approved');
  });

  it(`después de ${INVITE_CODE_FAILURES.max} códigos fallidos en una hora responde RATE_LIMITED`, async () => {
    // María ya falló 2 (NO-EXISTE y el de otro trabajo).
    for (let i = 2; i < INVITE_CODE_FAILURES.max; i++) {
      expect(
        await errorCode(await requestAccess(maria, ids.artista, { inviteCode: `MAL-${i}` })),
      ).toBe('INVITE_CODE_INVALID');
    }
    const limited = await requestAccess(maria, ids.artista, { inviteCode: 'FANS-2026' });
    expect(limited.status).toBe(429);
    expect(await errorCode(limited)).toBe('RATE_LIMITED');
    // Sin código puede seguir pidiendo acceso.
    expect((await requestAccess(maria, ids.artista)).status).toBe(200);
  });

  it('las respuestas con error no se guardan: la misma clave se puede reintentar', async () => {
    const key = randomUUID();
    await requestAccess(pedro, ids.warzone, {}, key);
    expect(await t.db.$count(idempotencyKeys, eq(idempotencyKeys.key, key))).toBe(0);
  });
});

describe('POST /v1/campaigns/:id/join («Quiero este trabajo»)', () => {
  it('toma un lugar, y repetirlo no toma otro', async () => {
    const before = await slotsTaken(ids.moda);
    const res = await join(maria, ids.moda);
    expect(res.status).toBe(200);
    const body = jobJoinResponseSchema.parse(await res.json());
    expect(body.campaignId).toBe(ids.moda);
    expect((await slotsTaken(ids.moda))?.slotsTaken).toBe((before?.slotsTaken ?? 0) + 1);

    const again = jobJoinResponseSchema.parse(await (await join(maria, ids.moda)).json());
    expect(again).toEqual(body);
    expect((await slotsTaken(ids.moda))?.slotsTaken).toBe((before?.slotsTaken ?? 0) + 1);
  });

  it('ya tomado, sale primero en «Tus trabajos»', async () => {
    const res = await t.app.request('/v1/me/campaigns', {
      headers: { authorization: `Bearer ${maria}` },
    });
    const body = myJobListResponseSchema.parse(await res.json());
    expect(body.items[0]).toMatchObject({
      id: ids.moda,
      videos: { total: 0, accepted: 0 },
      earnedCents: 0,
      pendingCents: 0,
    });
  });

  it('una privada sin acceso aprobado responde ACCESS_REQUIRED', async () => {
    const res = await join(pedro, ids.moda);
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('ACCESS_REQUIRED');
  });

  it('un trabajo lleno responde CAMPAIGN_FULL', async () => {
    const res = await join(pedro, ids.noches);
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('CAMPAIGN_FULL');
  });

  it('el último lugar deja el trabajo lleno', async () => {
    const day = 24 * 60 * 60 * 1000;
    const [last] = await t.db
      .insert(campaigns)
      .values({
        title: 'Un solo lugar',
        brandName: '[Prueba]',
        category: 'clip',
        description: 'Prueba',
        payModel: 'per_video',
        rateCents: 100,
        budgetCents: 1000,
        slotsTotal: 1,
        viewWindowDays: 7,
        requiredHashtag: '#Prueba',
        status: 'active',
        startsAt: new Date(Date.now() - day),
        endsAt: new Date(Date.now() + day),
      })
      .returning({ id: campaigns.id });
    const id = last?.id ?? '';

    // Pedro todavía no tomó ninguno: su siguiente paso es elegir.
    const step = await t.app.request('/v1/me/next-step', {
      headers: { authorization: `Bearer ${pedro}` },
    });
    expect(nextStepResponseSchema.parse(await step.json())).toEqual({ step: 'choose' });

    expect((await join(pedro, id)).status).toBe(200);
    expect(await slotsTaken(id)).toEqual({ slotsTaken: 1, status: 'full' });
    expect(await errorCode(await join(maria, id))).toBe('CAMPAIGN_FULL');

    const after = await t.app.request('/v1/me/next-step', {
      headers: { authorization: `Bearer ${pedro}` },
    });
    expect(nextStepResponseSchema.parse(await after.json())).toMatchObject({
      step: 'publish',
      job: { id },
    });
  });

  it('un trabajo terminado responde CAMPAIGN_ENDED', async () => {
    await t.db.update(campaigns).set({ status: 'ended' }).where(eq(campaigns.id, ids.warzone));
    const res = await join(pedro, ids.warzone);
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('CAMPAIGN_ENDED');
    await t.db.update(campaigns).set({ status: 'active' }).where(eq(campaigns.id, ids.warzone));
  });
});

describe('PUT y DELETE /v1/campaigns/:id/slot-alert (S3·lleno)', () => {
  const alert = (method: 'PUT' | 'DELETE', token: string, campaignId: string) =>
    call(method, `/v1/campaigns/${campaignId}/slot-alert`, { token });

  it('se activa en un trabajo lleno, sale en el detalle y se puede quitar', async () => {
    const on = await alert('PUT', pedro, ids.noches);
    expect(on.status).toBe(200);
    expect(slotAlertResponseSchema.parse(await on.json())).toEqual({
      campaignId: ids.noches,
      slotAlert: true,
    });
    // Pedirlo dos veces no duplica nada.
    expect((await alert('PUT', pedro, ids.noches)).status).toBe(200);
    expect(await t.db.$count(campaignSlotAlerts, eq(campaignSlotAlerts.userId, pedroId))).toBe(1);

    const detail = jobDetailSchema.parse(
      await (
        await t.app.request(`/v1/campaigns/${ids.noches}`, {
          headers: { authorization: `Bearer ${pedro}` },
        })
      ).json(),
    );
    expect(detail.viewer?.slotAlert).toBe(true);

    const off = await alert('DELETE', pedro, ids.noches);
    expect(slotAlertResponseSchema.parse(await off.json()).slotAlert).toBe(false);
    expect(await t.db.$count(campaignSlotAlerts, eq(campaignSlotAlerts.userId, pedroId))).toBe(0);
  });

  it('si ya avisamos, volver a pedirlo reactiva el aviso', async () => {
    await alert('PUT', pedro, ids.noches);
    await t.db
      .update(campaignSlotAlerts)
      .set({ notifiedAt: new Date() })
      .where(eq(campaignSlotAlerts.userId, pedroId));
    await alert('PUT', pedro, ids.noches);
    const [row] = await t.db
      .select({ notifiedAt: campaignSlotAlerts.notifiedAt })
      .from(campaignSlotAlerts)
      .where(eq(campaignSlotAlerts.userId, pedroId));
    expect(row?.notifiedAt).toBeNull();
  });

  it('en un trabajo con lugares responde CAMPAIGN_NOT_FULL', async () => {
    const res = await alert('PUT', pedro, ids.warzone);
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('CAMPAIGN_NOT_FULL');
  });

  it('en una privada sin acceso responde ACCESS_REQUIRED', async () => {
    const res = await alert('PUT', pedro, ids.moda);
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('ACCESS_REQUIRED');
  });
});
