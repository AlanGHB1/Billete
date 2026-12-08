import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  campaignAccessRequests,
  campaigns,
  socialAccounts,
  staffRoles,
  submissions,
  users,
} from '../schema';
import { createTestDb, pgErrorCode } from './testing';

type TestDb = Awaited<ReturnType<typeof createTestDb>>;

const CHECK_VIOLATION = '23514';
const UNIQUE_VIOLATION = '23505';

/** Reglas de integridad que la base hace cumplir aunque la API se equivoque. */
describe('restricciones del esquema', () => {
  let t: TestDb;
  let userId: string;
  let campaignId: string;
  let socialAccountId: string;

  async function failure(promise: Promise<unknown>): Promise<string | undefined> {
    return promise.then(
      () => 'no falló',
      (error: unknown) => pgErrorCode(error),
    );
  }

  const campaignValues = (overrides: Partial<typeof campaigns.$inferInsert> = {}) => ({
    title: 'Trabajo de prueba',
    brandName: '[Marca]',
    category: 'clip' as const,
    description: 'Descripción',
    payModel: 'per_1k_views' as const,
    rateCents: 200,
    budgetCents: 10_000,
    slotsTotal: 10,
    startsAt: new Date('2026-12-01T00:00:00Z'),
    endsAt: new Date('2026-12-31T00:00:00Z'),
    viewWindowDays: 7,
    requiredHashtag: '#Prueba',
    ...overrides,
  });

  beforeAll(async () => {
    t = await createTestDb();
    const [user] = await t.db.insert(users).values({ name: 'Prueba' }).returning({ id: users.id });
    const [campaign] = await t.db
      .insert(campaigns)
      .values(campaignValues())
      .returning({ id: campaigns.id });
    if (!user || !campaign) throw new Error('sin datos base');
    userId = user.id;
    campaignId = campaign.id;
    const [account] = await t.db
      .insert(socialAccounts)
      .values({ userId, platform: 'tiktok', handle: '@prueba', externalId: 'tt-1' })
      .returning({ id: socialAccounts.id });
    if (!account) throw new Error('sin cuenta social');
    socialAccountId = account.id;
  });

  afterAll(async () => {
    await t.close();
  });

  it('el teléfono tiene que estar en formato E.164', async () => {
    expect(await failure(t.db.insert(users).values({ name: 'X', phoneE164: '04125550134' }))).toBe(
      CHECK_VIOLATION,
    );
  });

  it('el hashtag de la campaña empieza con # y no tiene espacios', async () => {
    expect(
      await failure(t.db.insert(campaigns).values(campaignValues({ requiredHashtag: 'Prueba' }))),
    ).toBe(CHECK_VIOLATION);
    expect(
      await failure(
        t.db.insert(campaigns).values(campaignValues({ requiredHashtag: '#dos palabras' })),
      ),
    ).toBe(CHECK_VIOLATION);
  });

  it('no se toman más lugares de los que hay', async () => {
    expect(await failure(t.db.insert(campaigns).values(campaignValues({ slotsTaken: 11 })))).toBe(
      CHECK_VIOLATION,
    );
  });

  it('un video rechazado tiene que tener motivo', async () => {
    const values = {
      campaignId,
      userId,
      socialAccountId,
      url: 'https://www.tiktok.com/@prueba/video/1',
      platform: 'tiktok' as const,
      checklistConfirmed: [],
      status: 'rejected' as const,
    };
    expect(await failure(t.db.insert(submissions).values(values))).toBe(CHECK_VIOLATION);
  });

  it('el mismo video no se puede enviar dos veces', async () => {
    const values = {
      campaignId,
      userId,
      socialAccountId,
      url: 'https://www.tiktok.com/@prueba/video/2',
      platform: 'tiktok' as const,
      externalVideoId: 'video-2',
      checklistConfirmed: [],
    };
    await t.db.insert(submissions).values(values);
    expect(await failure(t.db.insert(submissions).values(values))).toBe(UNIQUE_VIOLATION);
  });

  it('solo un pedido de acceso pendiente por persona y campaña', async () => {
    await t.db.insert(campaignAccessRequests).values({ campaignId, userId });
    expect(await failure(t.db.insert(campaignAccessRequests).values({ campaignId, userId }))).toBe(
      UNIQUE_VIOLATION,
    );
  });

  it('campaign_admin va atado a una campaña, y los otros roles no', async () => {
    expect(await failure(t.db.insert(staffRoles).values({ userId, role: 'campaign_admin' }))).toBe(
      CHECK_VIOLATION,
    );
    expect(
      await failure(t.db.insert(staffRoles).values({ userId, role: 'reviewer', campaignId })),
    ).toBe(CHECK_VIOLATION);
    await t.db.insert(staffRoles).values({ userId, role: 'reviewer' });
    expect(await failure(t.db.insert(staffRoles).values({ userId, role: 'reviewer' }))).toBe(
      UNIQUE_VIOLATION,
    );
  });
});
