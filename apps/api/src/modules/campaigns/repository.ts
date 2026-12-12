import {
  campaignAccessRequests,
  campaignAssets,
  campaignInviteCodes,
  campaignMembers,
  campaignRules,
  campaigns,
  campaignSlotAlerts,
  campaignSteps,
  ledgerAccounts,
  ledgerEntries,
  ledgerTransactions,
  rateLimits,
  socialAccounts,
  staffRoles,
  submissions,
  users,
  type Database,
  type Transaction,
} from '@billete/db';
import type { CampaignCategory } from '@billete/shared';
import { and, asc, count, desc, eq, gt, inArray, isNull, lt, lte, ne, or, sql } from 'drizzle-orm';

/**
 * Acceso a datos de los trabajos (CLAUDE.md §3.2: el único lugar con queries de este módulo).
 * Sin reglas de negocio: eso está en `service.ts`.
 */

type Db = Database | Transaction;

const campaignColumns = {
  id: campaigns.id,
  title: campaigns.title,
  brandName: campaigns.brandName,
  category: campaigns.category,
  imageUrl: campaigns.imageUrl,
  description: campaigns.description,
  payModel: campaigns.payModel,
  rateCents: campaigns.rateCents,
  currency: campaigns.currency,
  slotsTotal: campaigns.slotsTotal,
  slotsTaken: campaigns.slotsTaken,
  startsAt: campaigns.startsAt,
  endsAt: campaigns.endsAt,
  viewWindowDays: campaigns.viewWindowDays,
  visibility: campaigns.visibility,
  requiredHashtag: campaigns.requiredHashtag,
  requiredMention: campaigns.requiredMention,
  minFollowers: campaigns.minFollowers,
  status: campaigns.status,
};

export type CampaignRow = Awaited<ReturnType<typeof findCampaign>> & {};

/** Se ve si no es borrador y ya empezó. Los terminados se ven en el detalle, no en la lista. */
const isVisible = (now: Date) => and(ne(campaigns.status, 'draft'), lte(campaigns.startsAt, now));

/** S0a y S2: abiertos o llenos, del más nuevo al más viejo (los IDs v7 van por fecha). */
export function listOpenCampaigns(
  db: Db,
  input: { now: Date; category?: CampaignCategory; beforeId?: string; limit: number },
) {
  return db
    .select(campaignColumns)
    .from(campaigns)
    .where(
      and(
        isVisible(input.now),
        inArray(campaigns.status, ['active', 'full']),
        gt(campaigns.endsAt, input.now),
        input.category ? eq(campaigns.category, input.category) : undefined,
        input.beforeId ? lt(campaigns.id, input.beforeId) : undefined,
      ),
    )
    .orderBy(desc(campaigns.id))
    .limit(input.limit);
}

export async function findCampaign(
  db: Db,
  id: string,
  now: Date,
  options: { lock?: boolean } = {},
) {
  const query = db
    .select(campaignColumns)
    .from(campaigns)
    .where(and(eq(campaigns.id, id), isVisible(now)));
  const [row] = await (options.lock ? query.for('update') : query);
  return row;
}

export function listRules(db: Db, campaignId: string) {
  return db
    .select({ id: campaignRules.id, kind: campaignRules.kind, text: campaignRules.text })
    .from(campaignRules)
    .where(eq(campaignRules.campaignId, campaignId))
    .orderBy(asc(campaignRules.sortOrder));
}

export async function countSteps(db: Db, campaignId: string): Promise<number> {
  return db.$count(campaignSteps, eq(campaignSteps.campaignId, campaignId));
}

/** Qué tiene la persona en cada trabajo: si lo tomó, sus pedidos de acceso y su aviso de lugares. */
export async function viewerRelations(db: Db, userId: string, campaignIds: string[]) {
  if (campaignIds.length === 0) return { members: [], requests: [], alerts: [] };
  const [members, requests, alerts] = await Promise.all([
    db
      .select({ campaignId: campaignMembers.campaignId, status: campaignMembers.status })
      .from(campaignMembers)
      .where(
        and(eq(campaignMembers.userId, userId), inArray(campaignMembers.campaignId, campaignIds)),
      ),
    db
      .select({
        campaignId: campaignAccessRequests.campaignId,
        status: campaignAccessRequests.status,
      })
      .from(campaignAccessRequests)
      .where(
        and(
          eq(campaignAccessRequests.userId, userId),
          inArray(campaignAccessRequests.campaignId, campaignIds),
        ),
      )
      .orderBy(desc(campaignAccessRequests.id)),
    db
      .select({ campaignId: campaignSlotAlerts.campaignId })
      .from(campaignSlotAlerts)
      .where(
        and(
          eq(campaignSlotAlerts.userId, userId),
          inArray(campaignSlotAlerts.campaignId, campaignIds),
          isNull(campaignSlotAlerts.notifiedAt),
        ),
      ),
  ]);
  return { members, requests, alerts };
}

/** Redes conectadas y activas, y el mayor número de seguidores entre ellas. */
export async function socialSummary(db: Db, userId: string) {
  const [row] = await db
    .select({
      connected: count(),
      maxFollowers: sql<number | null>`max(${socialAccounts.followerCount})`,
    })
    .from(socialAccounts)
    .where(and(eq(socialAccounts.userId, userId), eq(socialAccounts.status, 'active')));
  return { connected: (row?.connected ?? 0) > 0, maxFollowers: row?.maxFollowers ?? null };
}

// ── Tomar el trabajo ────────────────────────────────────────────────────────

export async function findMember(db: Db, campaignId: string, userId: string) {
  const [row] = await db
    .select({
      id: campaignMembers.id,
      status: campaignMembers.status,
      joinedAt: campaignMembers.joinedAt,
    })
    .from(campaignMembers)
    .where(and(eq(campaignMembers.campaignId, campaignId), eq(campaignMembers.userId, userId)));
  return row;
}

export async function takeSlot(
  tx: Transaction,
  campaign: { id: string; slotsTaken: number; slotsTotal: number },
) {
  const slotsTaken = campaign.slotsTaken + 1;
  await tx
    .update(campaigns)
    .set({ slotsTaken, ...(slotsTaken >= campaign.slotsTotal ? { status: 'full' as const } : {}) })
    .where(eq(campaigns.id, campaign.id));
}

export async function insertMember(tx: Transaction, campaignId: string, userId: string, at: Date) {
  const [row] = await tx
    .insert(campaignMembers)
    .values({ campaignId, userId, joinedAt: at })
    .returning({ joinedAt: campaignMembers.joinedAt });
  return row;
}

export async function reactivateMember(tx: Transaction, memberId: string, at: Date) {
  const [row] = await tx
    .update(campaignMembers)
    .set({ status: 'active', joinedAt: at })
    .where(eq(campaignMembers.id, memberId))
    .returning({ joinedAt: campaignMembers.joinedAt });
  return row;
}

// ── Pedir acceso ────────────────────────────────────────────────────────────

const requestColumns = {
  id: campaignAccessRequests.id,
  status: campaignAccessRequests.status,
  inviteCodeId: campaignAccessRequests.inviteCodeId,
  createdAt: campaignAccessRequests.createdAt,
  decidedAt: campaignAccessRequests.decidedAt,
};

export type AccessRequestRow = Awaited<ReturnType<typeof listAccessRequests>>[number];

/** Pedidos de la persona a ese trabajo, del más nuevo al más viejo. */
export function listAccessRequests(db: Db, campaignId: string, userId: string) {
  return db
    .select(requestColumns)
    .from(campaignAccessRequests)
    .where(
      and(
        eq(campaignAccessRequests.campaignId, campaignId),
        eq(campaignAccessRequests.userId, userId),
      ),
    )
    .orderBy(desc(campaignAccessRequests.id));
}

/** El código, si es de este trabajo y todavía sirve (sin anular, sin vencer y con usos). */
export async function findUsableInviteCode(
  tx: Transaction,
  campaignId: string,
  code: string,
  now: Date,
) {
  const [row] = await tx
    .select({ id: campaignInviteCodes.id })
    .from(campaignInviteCodes)
    .where(
      and(
        eq(campaignInviteCodes.code, code),
        eq(campaignInviteCodes.campaignId, campaignId),
        isNull(campaignInviteCodes.revokedAt),
        or(isNull(campaignInviteCodes.expiresAt), gt(campaignInviteCodes.expiresAt, now)),
        or(
          isNull(campaignInviteCodes.maxUses),
          lt(campaignInviteCodes.usesCount, campaignInviteCodes.maxUses),
        ),
      ),
    )
    .for('update');
  return row;
}

export async function useInviteCode(tx: Transaction, codeId: string) {
  await tx
    .update(campaignInviteCodes)
    .set({ usesCount: sql`${campaignInviteCodes.usesCount} + 1` })
    .where(eq(campaignInviteCodes.id, codeId));
}

export async function approveRequest(
  tx: Transaction,
  requestId: string,
  inviteCodeId: string,
  at: Date,
) {
  const [row] = await tx
    .update(campaignAccessRequests)
    .set({ status: 'approved', inviteCodeId, decidedAt: at })
    .where(eq(campaignAccessRequests.id, requestId))
    .returning(requestColumns);
  return row;
}

export async function insertRequest(
  tx: Transaction,
  values: {
    campaignId: string;
    userId: string;
    status: 'pending' | 'approved';
    inviteCodeId?: string;
    decidedAt?: Date;
  },
) {
  const [row] = await tx
    .insert(campaignAccessRequests)
    .values(values)
    .onConflictDoNothing()
    .returning(requestColumns);
  return row;
}

// ── Límite de códigos fallidos ──────────────────────────────────────────────
// Usa la tabla `rate_limits` (la misma que Better Auth, con otra clave) para que el límite
// sobreviva a reinicios y se comparta entre servidores.

export async function findRateLimit(db: Db, key: string) {
  const [row] = await db
    .select({ count: rateLimits.count, lastRequest: rateLimits.lastRequest })
    .from(rateLimits)
    .where(eq(rateLimits.key, key));
  return row;
}

export async function bumpRateLimit(db: Db, key: string, nowMs: number, windowMs: number) {
  await db
    .insert(rateLimits)
    .values({ key, count: 1, lastRequest: nowMs })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${nowMs} - ${rateLimits.lastRequest} >= ${windowMs} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        lastRequest: nowMs,
      },
    });
}

// ── Avísame si se abren lugares ─────────────────────────────────────────────

export async function upsertSlotAlert(db: Db, campaignId: string, userId: string) {
  await db
    .insert(campaignSlotAlerts)
    .values({ campaignId, userId })
    .onConflictDoUpdate({
      target: [campaignSlotAlerts.campaignId, campaignSlotAlerts.userId],
      set: { notifiedAt: null },
    });
}

export async function deleteSlotAlert(db: Db, campaignId: string, userId: string) {
  await db
    .delete(campaignSlotAlerts)
    .where(
      and(eq(campaignSlotAlerts.campaignId, campaignId), eq(campaignSlotAlerts.userId, userId)),
    );
}

// ── Mis trabajos (S1) ───────────────────────────────────────────────────────

/**
 * Trabajos que la persona tomó, del último que tomó al primero. El cursor es el ID de la fila de
 * `campaign_members`: la comparación usa la fecha exacta guardada (con microsegundos).
 */
export function listMemberships(
  db: Db,
  input: { userId: string; afterMemberId?: string; limit: number },
) {
  return db
    .select({
      memberId: campaignMembers.id,
      joinedAt: campaignMembers.joinedAt,
      ...campaignColumns,
    })
    .from(campaignMembers)
    .innerJoin(campaigns, eq(campaigns.id, campaignMembers.campaignId))
    .where(
      and(
        eq(campaignMembers.userId, input.userId),
        eq(campaignMembers.status, 'active'),
        ne(campaigns.status, 'draft'),
        input.afterMemberId
          ? sql`(${campaignMembers.joinedAt}, ${campaignMembers.id}) < (SELECT m.joined_at, m.id FROM campaign_members m WHERE m.id = ${input.afterMemberId})`
          : undefined,
      ),
    )
    .orderBy(desc(campaignMembers.joinedAt), desc(campaignMembers.id))
    .limit(input.limit);
}

/** Videos por trabajo: todos y los aceptados (contando vistas, por pagar o pagados). */
export function submissionCounts(db: Db, userId: string, campaignIds: string[]) {
  if (campaignIds.length === 0) return Promise.resolve([]);
  return db
    .select({
      campaignId: submissions.campaignId,
      total: count(),
      accepted: sql<number>`count(*) FILTER (WHERE ${submissions.status} IN ('counting', 'payable', 'paid'))::int`,
    })
    .from(submissions)
    .where(and(eq(submissions.userId, userId), inArray(submissions.campaignId, campaignIds)))
    .groupBy(submissions.campaignId);
}

/**
 * Dinero por trabajo, desde el ledger (CLAUDE.md §0.2: nunca guardado a mano): la suma de las
 * entradas en las cuentas `available` y `pending` de la persona que vienen de sus videos.
 */
export function earningsByCampaign(db: Db, userId: string, campaignIds: string[]) {
  if (campaignIds.length === 0) return Promise.resolve([]);
  return db
    .select({
      campaignId: submissions.campaignId,
      kind: ledgerAccounts.kind,
      totalCents: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::int`,
    })
    .from(ledgerEntries)
    .innerJoin(ledgerAccounts, eq(ledgerAccounts.id, ledgerEntries.accountId))
    .innerJoin(ledgerTransactions, eq(ledgerTransactions.id, ledgerEntries.transactionId))
    .innerJoin(
      submissions,
      and(
        eq(ledgerTransactions.referenceType, 'submission'),
        eq(ledgerTransactions.referenceId, submissions.id),
      ),
    )
    .where(
      and(
        eq(ledgerAccounts.ownerType, 'user'),
        eq(ledgerAccounts.ownerId, userId),
        inArray(ledgerAccounts.kind, ['available', 'pending']),
        eq(submissions.userId, userId),
        inArray(submissions.campaignId, campaignIds),
      ),
    )
    .groupBy(submissions.campaignId, ledgerAccounts.kind);
}

// ── Mi trabajo (S4) ─────────────────────────────────────────────────────────

/** «Cómo hacer tu video»: los pasos en orden. */
export function listSteps(db: Db, campaignId: string) {
  return db
    .select({ id: campaignSteps.id, title: campaignSteps.title, body: campaignSteps.body })
    .from(campaignSteps)
    .where(eq(campaignSteps.campaignId, campaignId))
    .orderBy(asc(campaignSteps.sortOrder));
}

/** El primer video explicativo del trabajo (S4f), si tiene. */
export async function findExplainer(db: Db, campaignId: string) {
  const [row] = await db
    .select({
      title: campaignAssets.title,
      storagePath: campaignAssets.storagePath,
      externalUrl: campaignAssets.externalUrl,
      durationSeconds: campaignAssets.durationSeconds,
    })
    .from(campaignAssets)
    .where(
      and(eq(campaignAssets.campaignId, campaignId), eq(campaignAssets.kind, 'explainer_video')),
    )
    .orderBy(asc(campaignAssets.sortOrder), asc(campaignAssets.id))
    .limit(1);
  return row;
}

/** Quien lleva el trabajo (rol `campaign_admin` de ese trabajo): «Carlos lleva esta campaña». */
export async function findCampaignAdmin(db: Db, campaignId: string) {
  const [row] = await db
    .select({ name: users.name, firstName: users.firstName })
    .from(staffRoles)
    .innerJoin(users, eq(users.id, staffRoles.userId))
    .where(and(eq(staffRoles.campaignId, campaignId), eq(staffRoles.role, 'campaign_admin')))
    .orderBy(asc(staffRoles.id))
    .limit(1);
  return row;
}

/** Hasta cuándo sigue contando vistas el último de sus videos que cuenta (S4·fin). */
export async function countingUntil(db: Db, userId: string, campaignId: string) {
  const [row] = await db
    .select({
      until: sql<Date | null>`max(${submissions.countingEndsAt})`.mapWith(
        submissions.countingEndsAt,
      ),
    })
    .from(submissions)
    .where(
      and(
        eq(submissions.userId, userId),
        eq(submissions.campaignId, campaignId),
        eq(submissions.status, 'counting'),
      ),
    );
  return row?.until ?? null;
}
