import type { Database } from '@billete/db';
import {
  AppError,
  JOB_EARNING_EXAMPLE_VIEWS,
  type AccessRequestResponse,
  type CampaignCategory,
  type JobAccessState,
  type JobDetailResponse,
  type JobEarningExample,
  type JobJoinResponse,
  type JobListResponse,
  type JobRequirement,
  type JobStatus,
  type JobSummary,
  type JobViewer,
  type MyJobListResponse,
  type MyWork,
  type NextStepResponse,
  type SlotAlertResponse,
} from '@billete/shared';
import { z } from 'zod';
import { decodeCursor, paginate } from '../../lib/cursor';
import * as repo from './repository';

/**
 * Reglas de los trabajos (Fase 3): qué se ve con y sin sesión, el estado que ve la persona,
 * tomar un trabajo con sus lugares, pedir acceso a las privadas y «Avísame si se abren lugares».
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Códigos de invitación fallidos que se permiten por persona en una hora. Evita probar códigos
 * al azar. Es un límite técnico (como los del login), no un valor de negocio.
 */
export const INVITE_CODE_FAILURES = { max: 10, windowMs: 60 * 60 * 1000 } as const;

type Campaign = repo.CampaignRow;

/** Lo que ve la persona: `ended` por fecha o estado; `full` sin lugares (aunque el job no pasó). */
export function jobStatus(campaign: Campaign, now: Date): JobStatus {
  if (campaign.status === 'ended' || campaign.endsAt.getTime() <= now.getTime()) return 'ended';
  if (campaign.status === 'full' || campaign.slotsTaken >= campaign.slotsTotal) return 'full';
  return 'active';
}

/** «Termina en 6 días»: redondeado hacia arriba, nunca negativo. */
export function daysLeft(endsAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY_MS));
}

/**
 * Calculadora de S3: «Si tu video llega a 10.000… ganas $20.00». Solo en el pago por vistas; en el
 * pago por video no hay nada que calcular. Enteros: vistas × centavos por mil / 1.000, hacia abajo.
 */
export function earningExamples(campaign: Pick<Campaign, 'payModel' | 'rateCents'>) {
  if (campaign.payModel !== 'per_1k_views') return [];
  return JOB_EARNING_EXAMPLE_VIEWS.map((views): JobEarningExample => ({
    views,
    earningsCents: Math.floor((views * campaign.rateCents) / 1000),
  }));
}

type Relations = Awaited<ReturnType<typeof repo.viewerRelations>>;

function accessState(
  visibility: Campaign['visibility'],
  joined: boolean,
  requestStatuses: string[],
): JobAccessState {
  if (visibility === 'public') return 'not_needed';
  if (joined || requestStatuses.includes('approved')) return 'approved';
  if (requestStatuses.includes('pending')) return 'pending';
  // Los pedidos vienen del más nuevo al más viejo: manda el último.
  if (requestStatuses[0] === 'rejected') return 'rejected';
  return 'none';
}

function viewerFor(campaign: Campaign, relations: Relations): JobViewer {
  const joined = relations.members.some(
    (member) => member.campaignId === campaign.id && member.status === 'active',
  );
  const statuses = relations.requests
    .filter((request) => request.campaignId === campaign.id)
    .map((request) => request.status);
  return {
    joined,
    access: accessState(campaign.visibility, joined, statuses),
    slotAlert: relations.alerts.some((alert) => alert.campaignId === campaign.id),
  };
}

function summary(campaign: Campaign, viewer: JobViewer | null, now: Date): JobSummary {
  return {
    locked: false,
    id: campaign.id,
    title: campaign.title,
    brandName: campaign.brandName,
    category: campaign.category,
    imageUrl: campaign.imageUrl,
    visibility: campaign.visibility,
    status: jobStatus(campaign, now),
    pay: { model: campaign.payModel, rateCents: campaign.rateCents, currency: campaign.currency },
    endsAt: campaign.endsAt.toISOString(),
    daysLeft: daysLeft(campaign.endsAt, now),
    slotsLeft: Math.max(0, campaign.slotsTotal - campaign.slotsTaken),
    slotsTotal: campaign.slotsTotal,
    viewer,
  };
}

/** Sin sesión, una privada no muestra nada más que el candado (S0a). */
const locked = (campaign: Campaign) =>
  ({ locked: true, id: campaign.id, visibility: 'private' }) as const;

const idCursorSchema = z.object({ id: z.uuid() });

// ── Lecturas ────────────────────────────────────────────────────────────────

export async function listJobs(
  db: Database,
  input: { userId: string | null; category?: CampaignCategory; cursor?: string; limit: number },
  now: Date,
): Promise<JobListResponse> {
  const beforeId = input.cursor ? decodeCursor(input.cursor, idCursorSchema).id : undefined;
  const rows = await repo.listOpenCampaigns(db, {
    now,
    category: input.category,
    beforeId,
    limit: input.limit + 1,
  });
  const relations = input.userId
    ? await repo.viewerRelations(
        db,
        input.userId,
        rows.map((row) => row.id),
      )
    : null;
  return paginate(
    rows,
    input.limit,
    (row) =>
      relations
        ? summary(row, viewerFor(row, relations), now)
        : row.visibility === 'private'
          ? locked(row)
          : summary(row, null, now),
    (row) => ({ id: row.id }),
  );
}

async function requirementsFor(
  db: Database,
  campaign: Campaign,
  userId: string | null,
): Promise<JobRequirement[]> {
  if (campaign.minFollowers === null || campaign.minFollowers <= 0) return [];
  const social = userId ? await repo.socialSummary(db, userId) : null;
  return [
    { kind: 'social_connected', met: social ? social.connected : null },
    {
      kind: 'min_followers',
      minFollowers: campaign.minFollowers,
      met: social ? (social.maxFollowers ?? 0) >= campaign.minFollowers : null,
    },
  ];
}

export async function getJob(
  db: Database,
  input: { userId: string | null; campaignId: string },
  now: Date,
): Promise<JobDetailResponse> {
  const campaign = await repo.findCampaign(db, input.campaignId, now);
  if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  if (!input.userId && campaign.visibility === 'private') return locked(campaign);

  const viewer = input.userId
    ? viewerFor(campaign, await repo.viewerRelations(db, input.userId, [campaign.id]))
    : null;
  const canSeeContent = campaign.visibility === 'public' || viewer?.access === 'approved';

  const [rules, stepsCount, requirements] = await Promise.all([
    canSeeContent ? repo.listRules(db, campaign.id) : Promise.resolve([]),
    canSeeContent ? repo.countSteps(db, campaign.id) : Promise.resolve(0),
    requirementsFor(db, campaign, input.userId),
  ]);

  return {
    ...summary(campaign, viewer, now),
    content: canSeeContent
      ? {
          description: campaign.description,
          requiredHashtag: campaign.requiredHashtag,
          requiredMention: campaign.requiredMention,
          viewWindowDays: campaign.viewWindowDays,
          rules,
          stepsCount,
        }
      : null,
    earningExamples: earningExamples(campaign),
    requirements,
  };
}

export async function listMyJobs(
  db: Database,
  input: { userId: string; cursor?: string; limit: number },
  now: Date,
): Promise<MyJobListResponse> {
  const afterMemberId = input.cursor ? decodeCursor(input.cursor, idCursorSchema).id : undefined;
  const rows = await repo.listMemberships(db, {
    userId: input.userId,
    afterMemberId,
    limit: input.limit + 1,
  });
  const ids = rows.slice(0, input.limit).map((row) => row.id);
  const [counts, earnings] = await Promise.all([
    repo.submissionCounts(db, input.userId, ids),
    repo.earningsByCampaign(db, input.userId, ids),
  ]);
  const cents = (campaignId: string, kind: 'available' | 'pending') =>
    earnings.find((row) => row.campaignId === campaignId && row.kind === kind)?.totalCents ?? 0;

  return paginate(
    rows,
    input.limit,
    (row) => {
      const videos = counts.find((item) => item.campaignId === row.id);
      return {
        id: row.id,
        title: row.title,
        brandName: row.brandName,
        category: row.category,
        imageUrl: row.imageUrl,
        status: jobStatus(row, now),
        endsAt: row.endsAt.toISOString(),
        joinedAt: row.joinedAt.toISOString(),
        videos: { total: videos?.total ?? 0, accepted: videos?.accepted ?? 0 },
        earnedCents: cents(row.id, 'available'),
        pendingCents: cents(row.id, 'pending'),
        currency: row.currency,
      };
    },
    (row) => ({ id: row.memberId }),
  );
}

/**
 * «Tu siguiente paso» (S1): si tiene un trabajo sin terminar, subir el video del último que tomó;
 * si no, elegir uno. «Cobra» depende del saldo y llega en la fase 6.
 */
export async function getNextStep(
  db: Database,
  userId: string,
  now: Date,
): Promise<NextStepResponse> {
  // Pocas filas por persona: se recorren hasta el primero sin terminar.
  const rows = await repo.listMemberships(db, { userId, limit: 50 });
  const current = rows.find((row) => jobStatus(row, now) !== 'ended');
  if (!current) return { step: 'choose' };
  return {
    step: 'publish',
    job: {
      id: current.id,
      title: current.title,
      category: current.category,
      imageUrl: current.imageUrl,
    },
  };
}

// ── Acciones ────────────────────────────────────────────────────────────────

async function hasApprovedAccess(db: Database, campaignId: string, userId: string) {
  const requests = await repo.listAccessRequests(db, campaignId, userId);
  return requests.some((request) => request.status === 'approved');
}

/**
 * «Quiero este trabajo» (S3). Toma un lugar y, si era el último, el trabajo pasa a `full`.
 * Si ya lo tenía, responde lo mismo sin tomar otro lugar (se puede reintentar sin miedo).
 * La fila del trabajo se bloquea para que dos personas no tomen el último lugar a la vez.
 */
export async function joinJob(
  db: Database,
  input: { userId: string; campaignId: string },
  now: Date,
): Promise<JobJoinResponse> {
  return db.transaction(async (tx) => {
    const campaign = await repo.findCampaign(tx, input.campaignId, now, { lock: true });
    if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');

    const member = await repo.findMember(tx, campaign.id, input.userId);
    if (member?.status === 'active') {
      return { campaignId: campaign.id, joinedAt: member.joinedAt.toISOString() };
    }
    if (member?.status === 'removed') {
      throw new AppError('FORBIDDEN', 'La persona fue quitada de este trabajo');
    }

    if (campaign.visibility === 'private') {
      const requests = await repo.listAccessRequests(tx, campaign.id, input.userId);
      if (!requests.some((request) => request.status === 'approved')) {
        throw new AppError('ACCESS_REQUIRED');
      }
    }
    const status = jobStatus(campaign, now);
    if (status === 'ended') throw new AppError('CAMPAIGN_ENDED');
    if (status === 'full') throw new AppError('CAMPAIGN_FULL');

    await repo.takeSlot(tx, campaign);
    const joined = member
      ? await repo.reactivateMember(tx, member.id, now)
      : await repo.insertMember(tx, campaign.id, input.userId, now);
    if (!joined)
      throw new AppError('INTERNAL_ERROR', 'No se pudo guardar la persona en el trabajo');
    return { campaignId: campaign.id, joinedAt: joined.joinedAt.toISOString() };
  });
}

function toAccessResponse(campaignId: string, row: repo.AccessRequestRow): AccessRequestResponse {
  return {
    campaignId,
    status: row.status,
    viaInviteCode: row.inviteCodeId !== null,
    requestedAt: row.createdAt.toISOString(),
    decidedAt: row.decidedAt?.toISOString() ?? null,
  };
}

const inviteLimitKey = (userId: string) => `campaign-invite:${userId}`;

/**
 * «Pedir acceso» (S2b). Con un código válido entra al momento (`approved`, CLAUDE.md §9); sin
 * código queda `pending` hasta que la marca decida. Se puede reintentar: si ya hay un pedido
 * pendiente o aprobado, responde ese. Tras un «no», solo se vuelve a entrar con código.
 */
export async function requestAccess(
  db: Database,
  input: { userId: string; campaignId: string; inviteCode?: string },
  now: Date,
): Promise<AccessRequestResponse> {
  const limitKey = inviteLimitKey(input.userId);
  if (input.inviteCode) {
    const limit = await repo.findRateLimit(db, limitKey);
    if (
      limit &&
      limit.count >= INVITE_CODE_FAILURES.max &&
      now.getTime() - limit.lastRequest < INVITE_CODE_FAILURES.windowMs
    ) {
      throw new AppError('RATE_LIMITED', 'Demasiados códigos de invitación fallidos');
    }
  }

  try {
    return await db.transaction(async (tx) => {
      const campaign = await repo.findCampaign(tx, input.campaignId, now);
      if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
      if (campaign.visibility === 'public') throw new AppError('ACCESS_NOT_NEEDED');
      if (jobStatus(campaign, now) === 'ended') throw new AppError('CAMPAIGN_ENDED');

      const requests = await repo.listAccessRequests(tx, campaign.id, input.userId);
      const approved = requests.find((request) => request.status === 'approved');
      if (approved) return toAccessResponse(campaign.id, approved);
      const pending = requests.find((request) => request.status === 'pending');

      if (input.inviteCode) {
        const code = await repo.findUsableInviteCode(tx, campaign.id, input.inviteCode, now);
        if (!code) throw new AppError('INVITE_CODE_INVALID');
        await repo.useInviteCode(tx, code.id);
        const row = pending
          ? await repo.approveRequest(tx, pending.id, code.id, now)
          : await repo.insertRequest(tx, {
              campaignId: campaign.id,
              userId: input.userId,
              status: 'approved',
              inviteCodeId: code.id,
              decidedAt: now,
            });
        if (!row) throw new AppError('CONFLICT', 'El pedido cambió mientras se guardaba');
        return toAccessResponse(campaign.id, row);
      }

      if (pending) return toAccessResponse(campaign.id, pending);
      if (requests[0]?.status === 'rejected') throw new AppError('ACCESS_REJECTED');
      const row = await repo.insertRequest(tx, {
        campaignId: campaign.id,
        userId: input.userId,
        status: 'pending',
      });
      if (!row) throw new AppError('CONFLICT', 'Ya hay un pedido pendiente');
      return toAccessResponse(campaign.id, row);
    });
  } catch (error) {
    // El fallo se cuenta fuera de la transacción (si no, se desharía con ella).
    if (error instanceof AppError && error.code === 'INVITE_CODE_INVALID') {
      await repo.bumpRateLimit(db, limitKey, now.getTime(), INVITE_CODE_FAILURES.windowMs);
    }
    throw error;
  }
}

/** La persona puede ver el trabajo entero: público, o privado con acceso aprobado o tomado. */
async function assertCanSee(db: Database, campaign: Campaign, userId: string) {
  if (campaign.visibility === 'public') return;
  const member = await repo.findMember(db, campaign.id, userId);
  if (member?.status === 'active') return;
  if (!(await hasApprovedAccess(db, campaign.id, userId))) throw new AppError('ACCESS_REQUIRED');
}

/** «Avísame si se abren lugares» (S3·lleno). Volver a pedirlo reactiva el aviso. */
export async function enableSlotAlert(
  db: Database,
  input: { userId: string; campaignId: string },
  now: Date,
): Promise<SlotAlertResponse> {
  const campaign = await repo.findCampaign(db, input.campaignId, now);
  if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  await assertCanSee(db, campaign, input.userId);
  const status = jobStatus(campaign, now);
  if (status === 'ended') throw new AppError('CAMPAIGN_ENDED');
  if (status === 'active') throw new AppError('CAMPAIGN_NOT_FULL');
  await repo.upsertSlotAlert(db, campaign.id, input.userId);
  return { campaignId: campaign.id, slotAlert: true };
}

export async function disableSlotAlert(
  db: Database,
  input: { userId: string; campaignId: string },
  now: Date,
): Promise<SlotAlertResponse> {
  const campaign = await repo.findCampaign(db, input.campaignId, now);
  if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  await repo.deleteSlotAlert(db, campaign.id, input.userId);
  return { campaignId: campaign.id, slotAlert: false };
}

// ── Mi trabajo (S4) ─────────────────────────────────────────────────────────

/**
 * «Mi trabajo» (S4 y S4·fin): lo ganado en ese trabajo, si todavía se puede subir, reglas, pasos,
 * video explicativo y quién lo lleva. Solo para quien lo tomó (`CAMPAIGN_NOT_JOINED`).
 * «Tus videos» va aparte y paginado (`GET /v1/me/submissions?campaignId=`).
 */
export async function getMyWork(
  db: Database,
  input: { userId: string; campaignId: string },
  now: Date,
): Promise<MyWork> {
  const campaign = await repo.findCampaign(db, input.campaignId, now);
  if (!campaign) throw new AppError('NOT_FOUND', 'Trabajo no encontrado');
  const member = await repo.findMember(db, campaign.id, input.userId);
  if (member?.status !== 'active') throw new AppError('CAMPAIGN_NOT_JOINED');

  const [rules, steps, explainer, admin, counts, earnings, until, social] = await Promise.all([
    repo.listRules(db, campaign.id),
    repo.listSteps(db, campaign.id),
    repo.findExplainer(db, campaign.id),
    repo.findCampaignAdmin(db, campaign.id),
    repo.submissionCounts(db, input.userId, [campaign.id]),
    repo.earningsByCampaign(db, input.userId, [campaign.id]),
    repo.countingUntil(db, input.userId, campaign.id),
    repo.socialSummary(db, input.userId),
  ]);
  const cents = (kind: 'available' | 'pending') =>
    earnings.find((row) => row.kind === kind)?.totalCents ?? 0;
  const status = jobStatus(campaign, now);

  return {
    job: {
      id: campaign.id,
      title: campaign.title,
      brandName: campaign.brandName,
      category: campaign.category,
      imageUrl: campaign.imageUrl,
      status,
      endsAt: campaign.endsAt.toISOString(),
      pay: { model: campaign.payModel, rateCents: campaign.rateCents, currency: campaign.currency },
      requiredHashtag: campaign.requiredHashtag,
      requiredMention: campaign.requiredMention,
      viewWindowDays: campaign.viewWindowDays,
    },
    joinedAt: member.joinedAt.toISOString(),
    earnings: {
      earnedCents: cents('available'),
      pendingCents: cents('pending'),
      acceptedVideos: counts[0]?.accepted ?? 0,
      totalVideos: counts[0]?.total ?? 0,
      currency: campaign.currency,
    },
    canSubmit: status !== 'ended',
    countingUntil: until?.toISOString() ?? null,
    socialConnected: social.connected,
    rules,
    steps,
    // Los videos guardados en Storage necesitan URL firmada (pendiente): solo enlaces externos.
    explainerVideo: explainer?.externalUrl
      ? {
          title: explainer.title,
          url: explainer.externalUrl,
          durationSeconds: explainer.durationSeconds,
        }
      : null,
    admin: admin ? { name: admin.firstName ?? admin.name } : null,
  };
}
