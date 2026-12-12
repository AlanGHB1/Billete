import {
  auditLog,
  campaignMembers,
  campaignRules,
  campaigns,
  ledgerAccounts,
  ledgerEntries,
  outboxEvents,
  submissionAppeals,
  submissions,
  users,
} from '@billete/db';
import {
  myWorkSchema,
  submissionCreateResponseSchema,
  submissionDetailSchema,
  submissionListResponseSchema,
} from '@billete/shared';
import { and, asc, eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSocialPublishDeps } from '../../test-utils/publish';
import { createMoneyTestbed, errorCode, newKey, type MoneyTestbed } from '../../test-utils/money';
import { acceptSubmission, rejectSubmission } from './review';
import { SUBMISSION_TRANSITIONS, canTransition } from './state';

let bed: MoneyTestbed;
let maria: string;
let reviewerId: string;
const ids = {} as Record<'warzone' | 'podcast' | 'noches' | 'moda', string>;
const deps = createSocialPublishDeps();

/** Video de TikTok con un id nuevo en cada llamada. */
let videoCounter = 7_440_000_000_000_000_000n;
const tiktokLink = (id?: string) => {
  videoCounter += 1n;
  return `https://www.tiktok.com/@maria.clips/video/${id ?? String(videoCounter)}`;
};

async function campaignId(title: string): Promise<string> {
  const [row] = await bed.db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(eq(campaigns.title, title));
  if (!row) throw new Error(`falta el trabajo ${title}`);
  return row.id;
}

async function ruleIds(id: string): Promise<string[]> {
  const rows = await bed.db
    .select({ id: campaignRules.id })
    .from(campaignRules)
    .where(eq(campaignRules.campaignId, id))
    .orderBy(asc(campaignRules.sortOrder));
  return rows.map((row) => row.id);
}

async function submissionId(title: string): Promise<string> {
  const [row] = await bed.db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.videoTitle, title));
  if (!row) throw new Error(`falta el video ${title}`);
  return row.id;
}

const submit = async (
  token: string,
  body: { campaignId: string; url: string; confirmedRuleIds?: string[] },
  key: string | null = newKey(),
) =>
  bed.call('POST', '/v1/submissions', {
    token,
    body: { ...body, confirmedRuleIds: body.confirmedRuleIds ?? (await ruleIds(body.campaignId)) },
    ...(key ? { idempotencyKey: key } : {}),
  });

/** Persona nueva que toma Warzone y conecta su TikTok. */
async function creator(options: { social?: boolean } = {}) {
  const userId = await bed.createUser();
  const token = await bed.sessionFor(userId);
  const joined = await bed.call('POST', `/v1/campaigns/${ids.warzone}/join`, {
    token,
    idempotencyKey: newKey(),
  });
  if (joined.status !== 200) throw new Error(`join respondió ${joined.status}`);
  if (options.social !== false) {
    const res = await bed.call('POST', '/v1/me/social-accounts', {
      token,
      body: { platform: 'tiktok', code: `creador.${userId.slice(-8)}` },
      idempotencyKey: newKey(),
    });
    if (res.status !== 201) throw new Error(`conectar respondió ${res.status}`);
  }
  return { userId, token };
}

beforeAll(async () => {
  bed = await createMoneyTestbed({ publish: deps });
  maria = await bed.sessionFor(bed.mariaId);
  ids.warzone = await campaignId('Streamer de Warzone');
  ids.podcast = await campaignId('Podcast Negocios Locales');
  ids.noches = await campaignId('Noches de Caracas');
  ids.moda = await campaignId('[Marca de moda]');
  const [reviewer] = await bed.db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, 'revision.demo@billete.app'));
  if (!reviewer) throw new Error('falta el revisor del seed');
  reviewerId = reviewer.id;
});

afterAll(async () => {
  await bed.close();
});

describe('máquina de estados del video', () => {
  it('solo permite las transiciones de docs/estados.md', () => {
    expect(canTransition('in_review', 'counting')).toBe(true);
    expect(canTransition('rejected', 'appealed')).toBe(true);
    expect(canTransition('appealed', 'rejected_final')).toBe(true);
    expect(canTransition('rejected', 'counting')).toBe(false);
    expect(canTransition('paid', 'rejected')).toBe(false);
    expect(canTransition('rejected_final', 'appealed')).toBe(false);
    expect(SUBMISSION_TRANSITIONS.paid).toEqual([]);
  });
});

describe('GET /v1/me/campaigns/:id («Mi trabajo», S4)', () => {
  it('María en Warzone: $18.60 con 3 videos, reglas, 4 pasos y Carlos de admin', async () => {
    const res = await bed.call('GET', `/v1/me/campaigns/${ids.warzone}`, { token: maria });
    expect(res.status).toBe(200);
    const body = myWorkSchema.parse(await res.json());
    expect(body.earnings).toEqual({
      earnedCents: 1860,
      pendingCents: 680,
      acceptedVideos: 3,
      totalVideos: 5,
      currency: 'USD',
    });
    expect(body.job).toMatchObject({
      title: 'Streamer de Warzone',
      requiredHashtag: '#WarzoneClips',
    });
    expect(body.rules).toHaveLength(3);
    expect(body.steps.map((step) => step.title)).toEqual([
      'Elige una jugada',
      'Recórtala',
      'Publícala en TikTok',
      'Pega el link aquí',
    ]);
    expect(body).toMatchObject({
      canSubmit: true,
      socialConnected: true,
      admin: { name: 'Carlos' },
      explainerVideo: null,
    });
    expect(body.countingUntil).not.toBeNull();
  });

  it('un trabajo que no tomó responde CAMPAIGN_NOT_JOINED', async () => {
    const res = await bed.call('GET', `/v1/me/campaigns/${ids.noches}`, { token: maria });
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('CAMPAIGN_NOT_JOINED');
  });
});

describe('GET /v1/me/submissions («Tus videos», S4)', () => {
  it('los de Warzone, del más nuevo al más viejo, con estado, vistas y dinero', async () => {
    const res = await bed.call('GET', `/v1/me/submissions?campaignId=${ids.warzone}`, {
      token: maria,
    });
    expect(res.status).toBe(200);
    const page = submissionListResponseSchema.parse(await res.json());
    expect(
      page.items.map((item) => [
        item.title,
        item.status,
        item.views,
        item.earnedCents,
        item.pendingCents,
        item.rejectionReason,
      ]),
    ).toEqual([
      ['Clip de hace 20 min', 'in_review', null, 0, 0, null],
      ['Clip de hoy', 'counting', 3400, 0, 680, null],
      ['Clip con música', 'rejected', null, 0, 0, 'copyright_music'],
      ['Jugada del minuto 42', 'paid', 6200, 1240, 0, null],
      ['Reacción al final', 'paid', 3100, 620, 0, null],
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it('pagina con cursor', async () => {
    const first = submissionListResponseSchema.parse(
      await (await bed.call('GET', '/v1/me/submissions?limit=4', { token: maria })).json(),
    );
    expect(first.items).toHaveLength(4);
    expect(first.nextCursor).not.toBeNull();
    const second = submissionListResponseSchema.parse(
      await (
        await bed.call('GET', `/v1/me/submissions?limit=4&cursor=${first.nextCursor ?? ''}`, {
          token: maria,
        })
      ).json(),
    );
    expect(second.items).toHaveLength(3);
    expect(second.nextCursor).toBeNull();
    const all = [...first.items, ...second.items].map((item) => item.id);
    expect(new Set(all).size).toBe(7);
  });
});

describe('GET /v1/submissions/:id (S4·✕)', () => {
  it('el video no aceptado trae el motivo, la nota y «No estoy de acuerdo»', async () => {
    const id = await submissionId('Clip con música');
    const res = await bed.call('GET', `/v1/submissions/${id}`, { token: maria });
    expect(res.status).toBe(200);
    const body = submissionDetailSchema.parse(await res.json());
    expect(body).toMatchObject({
      status: 'rejected',
      rejectionReason: 'copyright_music',
      canAppeal: true,
      appeal: null,
      campaign: { title: 'Streamer de Warzone' },
    });
    expect(body.rejectionNote).toContain('0:12');
  });

  it('el video de otra persona no existe para ti', async () => {
    const token = await bed.sessionFor(await bed.createUser());
    const id = await submissionId('Clip con música');
    expect(await errorCode(await bed.call('GET', `/v1/submissions/${id}`, { token }))).toBe(
      'NOT_FOUND',
    );
  });
});

describe('POST /v1/submissions (S4a «Enviar mi video»)', () => {
  it('pide Idempotency-Key', async () => {
    const res = await submit(maria, { campaignId: ids.warzone, url: tiktokLink() }, null);
    expect(await errorCode(res)).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('S4a·!: un link que no es de TikTok o Instagram', async () => {
    const res = await submit(maria, { campaignId: ids.warzone, url: 'mi video de ayer' });
    expect(res.status).toBe(400);
    expect(await errorCode(res)).toBe('SUBMISSION_LINK_INVALID');
  });

  it('S4a·!!: faltan reglas por confirmar', async () => {
    const [firstRule] = await ruleIds(ids.warzone);
    const res = await submit(maria, {
      campaignId: ids.warzone,
      url: tiktokLink(),
      confirmedRuleIds: firstRule ? [firstRule] : [],
    });
    expect(await errorCode(res)).toBe('SUBMISSION_RULES_NOT_CONFIRMED');
  });

  it('sin tomar el trabajo responde CAMPAIGN_NOT_JOINED', async () => {
    const res = await submit(maria, { campaignId: ids.noches, url: tiktokLink() });
    expect(await errorCode(res)).toBe('CAMPAIGN_NOT_JOINED');
  });

  it('sin la red del link conectada responde SOCIAL_ACCOUNT_REQUIRED (→ S4b)', async () => {
    const { token } = await creator({ social: false });
    const res = await submit(token, { campaignId: ids.warzone, url: tiktokLink() });
    expect(res.status).toBe(403);
    expect(await errorCode(res)).toBe('SOCIAL_ACCOUNT_REQUIRED');
    const instagram = await submit(maria, {
      campaignId: ids.warzone,
      url: 'https://www.instagram.com/reel/C9xYz_12-AB/',
    });
    expect(await errorCode(instagram)).toBe('SOCIAL_ACCOUNT_REQUIRED');
  });

  it('el primer video queda en revisión y avisa que es el primero; el segundo no', async () => {
    const { token, userId } = await creator();
    const key = newKey();
    const url = tiktokLink();
    const res = await submit(token, { campaignId: ids.warzone, url }, key);
    expect(res.status).toBe(201);
    const body = submissionCreateResponseSchema.parse(await res.json());
    expect(body.isFirstSubmission).toBe(true);
    expect(body.submission).toMatchObject({
      status: 'in_review',
      platform: 'tiktok',
      url,
      earnedCents: 0,
      views: null,
    });

    // Reintento con la misma clave: la misma respuesta, sin otro video.
    const replay = await submit(token, { campaignId: ids.warzone, url }, key);
    expect(replay.status).toBe(201);
    expect(replay.headers.get('Idempotent-Replayed')).toBe('true');
    expect(await bed.db.$count(submissions, eq(submissions.userId, userId))).toBe(1);

    const [row] = await bed.db
      .select({ checklist: submissions.checklistConfirmed })
      .from(submissions)
      .where(eq(submissions.id, body.submission.id));
    expect(row?.checklist).toHaveLength(3);
    expect(
      await bed.db.$count(
        outboxEvents,
        sql`${outboxEvents.payload}->>'submission_id' = ${body.submission.id}`,
      ),
    ).toBe(1);

    const second = await submit(token, { campaignId: ids.warzone, url: tiktokLink() });
    expect(submissionCreateResponseSchema.parse(await second.json()).isFirstSubmission).toBe(false);
  });

  it('el mismo video dos veces responde SUBMISSION_DUPLICATE', async () => {
    const { token } = await creator();
    const url = tiktokLink();
    expect((await submit(token, { campaignId: ids.warzone, url })).status).toBe(201);
    const res = await submit(token, { campaignId: ids.warzone, url });
    expect(res.status).toBe(409);
    expect(await errorCode(res)).toBe('SUBMISSION_DUPLICATE');
  });

  it('un video que no es de su cuenta o de antes de tomar el trabajo no se acepta', async () => {
    const { token } = await creator();
    const notFound = await submit(token, {
      campaignId: ids.warzone,
      url: tiktokLink('99999'),
    });
    expect(await errorCode(notFound)).toBe('SUBMISSION_VIDEO_NOT_FOUND');
    const tooOld = await submit(token, { campaignId: ids.warzone, url: tiktokLink('11111') });
    expect(await errorCode(tooOld)).toBe('SUBMISSION_VIDEO_TOO_OLD');
  });
});

describe('POST /v1/submissions/:id/appeal (S4·? «Pide otra revisión»)', () => {
  it('pasa a «Lo revisamos otra vez» y solo se puede una vez', async () => {
    const id = await submissionId('Clip con música');
    const res = await bed.call('POST', `/v1/submissions/${id}/appeal`, {
      token: maria,
      body: { reason: 'royalty_free_music', note: 'La saqué de la biblioteca libre de TikTok.' },
      idempotencyKey: newKey(),
    });
    expect(res.status).toBe(201);
    const body = submissionDetailSchema.parse(await res.json());
    expect(body).toMatchObject({
      status: 'appealed',
      canAppeal: false,
      rejectionReason: 'copyright_music',
      appeal: { reason: 'royalty_free_music', status: 'pending' },
    });

    const again = await bed.call('POST', `/v1/submissions/${id}/appeal`, {
      token: maria,
      body: { reason: 'other' },
      idempotencyKey: newKey(),
    });
    expect(again.status).toBe(409);
    expect(await errorCode(again)).toBe('APPEAL_NOT_ALLOWED');
  });

  it('un video aceptado no se puede apelar', async () => {
    const id = await submissionId('Clip de hoy');
    const res = await bed.call('POST', `/v1/submissions/${id}/appeal`, {
      token: maria,
      body: { reason: 'is_vertical' },
      idempotencyKey: newKey(),
    });
    expect(await errorCode(res)).toBe('APPEAL_NOT_ALLOWED');
  });
});

describe('revisión del equipo (servicio interno)', () => {
  async function newSubmission() {
    const { token, userId } = await creator();
    const res = await submit(token, { campaignId: ids.warzone, url: tiktokLink() });
    const body = submissionCreateResponseSchema.parse(await res.json());
    return { token, userId, id: body.submission.id };
  }

  it('aceptar: cuenta vistas 7 días y queda en audit_log', async () => {
    const { token, id } = await newSubmission();
    await acceptSubmission(bed.db, deps, { submissionId: id, reviewerId });
    const body = submissionDetailSchema.parse(
      await (await bed.call('GET', `/v1/submissions/${id}`, { token })).json(),
    );
    expect(body.status).toBe('counting');
    const [row] = await bed.db
      .select({ start: submissions.countingStartedAt, end: submissions.countingEndsAt })
      .from(submissions)
      .where(eq(submissions.id, id));
    expect((row?.end?.getTime() ?? 0) - (row?.start?.getTime() ?? 0)).toBe(7 * 86_400_000);
    expect(
      await bed.db.$count(
        auditLog,
        and(eq(auditLog.entityId, id), eq(auditLog.action, 'submission.accept')),
      ),
    ).toBe(1);
    // Una segunda vez no se puede.
    await expect(
      acceptSubmission(bed.db, deps, { submissionId: id, reviewerId }),
    ).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  });

  it('rechazar, apelar y rechazar otra vez deja «No se aceptó» sin más apelación', async () => {
    const { token, id } = await newSubmission();
    await rejectSubmission(bed.db, deps, {
      submissionId: id,
      reviewerId,
      reason: 'not_vertical',
      note: 'El video es horizontal.',
    });
    await bed.call('POST', `/v1/submissions/${id}/appeal`, {
      token,
      body: { reason: 'is_vertical' },
      idempotencyKey: newKey(),
    });
    await rejectSubmission(bed.db, deps, { submissionId: id, reviewerId, reason: 'not_vertical' });
    const body = submissionDetailSchema.parse(
      await (await bed.call('GET', `/v1/submissions/${id}`, { token })).json(),
    );
    expect(body).toMatchObject({
      status: 'rejected_final',
      canAppeal: false,
      appeal: { status: 'rejected' },
    });
  });

  it('aceptar una apelación cuenta las vistas desde el día del envío', async () => {
    const { token, id } = await newSubmission();
    await rejectSubmission(bed.db, deps, {
      submissionId: id,
      reviewerId,
      reason: 'missing_hashtag',
    });
    await bed.call('POST', `/v1/submissions/${id}/appeal`, {
      token,
      body: { reason: 'has_hashtag' },
      idempotencyKey: newKey(),
    });
    await acceptSubmission(bed.db, deps, { submissionId: id, reviewerId });
    const [row] = await bed.db
      .select({
        status: submissions.status,
        start: submissions.countingStartedAt,
        createdAt: submissions.createdAt,
      })
      .from(submissions)
      .where(eq(submissions.id, id));
    expect(row?.status).toBe('counting');
    expect(row?.start?.getTime()).toBe(row?.createdAt.getTime());
    const [appeal] = await bed.db
      .select({ status: submissionAppeals.status })
      .from(submissionAppeals)
      .where(eq(submissionAppeals.submissionId, id));
    expect(appeal?.status).toBe('accepted');
    const detail = submissionDetailSchema.parse(
      await (await bed.call('GET', `/v1/submissions/${id}`, { token })).json(),
    );
    expect(detail.rejectionReason).toBeNull();
  });

  it('el motivo «other» necesita una nota', async () => {
    const { id } = await newSubmission();
    await expect(
      rejectSubmission(bed.db, deps, { submissionId: id, reviewerId, reason: 'other' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('pago por video: al aceptar, la tarifa queda «en camino» desde el presupuesto', async () => {
    const { userId, token } = await creator();
    // [Marca de moda] es privada y paga $5 por video: se entra directo para la prueba.
    await bed.db.insert(campaignMembers).values({ campaignId: ids.moda, userId });
    const res = await submit(token, { campaignId: ids.moda, url: tiktokLink() });
    const { submission } = submissionCreateResponseSchema.parse(await res.json());
    await acceptSubmission(bed.db, deps, { submissionId: submission.id, reviewerId });

    const [pending] = await bed.db
      .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int` })
      .from(ledgerEntries)
      .innerJoin(ledgerAccounts, eq(ledgerAccounts.id, ledgerEntries.accountId))
      .where(and(eq(ledgerAccounts.ownerId, userId), eq(ledgerAccounts.kind, 'pending')));
    expect(pending?.total).toBe(500);
    const detail = submissionDetailSchema.parse(
      await (await bed.call('GET', `/v1/submissions/${submission.id}`, { token })).json(),
    );
    expect(detail).toMatchObject({ status: 'counting', pendingCents: 500, earnedCents: 0 });
  });
});
